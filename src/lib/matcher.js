import { normalizeName, formatOU } from "./normalizer.js";

const STATUS_MATCH_SCHOOL = "PADANAN DITEMUI (SEKOLAH)";
const STATUS_MATCH_GLOBAL = "PADANAN DITEMUI (GLOBAL)";
const STATUS_DUPLICATE =
  "DATA DUPLICATE, Sila buat carian di delima.tech4ag.my untuk pengesahan";
const STATUS_NOT_FOUND = "TIADA DATA, data tiada di OU JPN Melaka";
const LABEL_DUPLICATE = "DUPLIKASI REKOD";
const LABEL_NOT_FOUND = "TIADA DATA";

function buildLookupDictionary(supabaseData) {
  const dictionary = new Map();
  if (!Array.isArray(supabaseData)) {
    return dictionary;
  }

  for (const row of supabaseData) {
    if (!row || !row.nama_penuh) {
      continue;
    }

    const cleanName = normalizeName(row.nama_penuh);
    if (!cleanName) {
      continue;
    }

    const existing = dictionary.get(cleanName);
    if (existing) {
      existing.push(row);
    } else {
      dictionary.set(cleanName, [row]);
    }
  }

  return dictionary;
}

function findColumnIndex(headers, columnName) {
  const target = columnName.toUpperCase();
  return headers.findIndex(
    (header) =>
      header !== null &&
      header !== undefined &&
      String(header).trim().toUpperCase() === target,
  );
}

function formatOptionalCell(row, colIndex) {
  if (colIndex === -1 || colIndex >= row.length) {
    return "-";
  }

  const value = row[colIndex];
  if (value === null || value === undefined) {
    return "-";
  }

  const text = String(value).trim();
  return text ? text : "-";
}

function getSortWeight(row) {
  if (row.statusFlag === true) {
    return 1;
  }
  if (
    row.dbName === LABEL_DUPLICATE ||
    String(row.status || "").includes("DUPLICATE")
  ) {
    return 2;
  }
  return 3;
}

export function sortMatchResults(results) {
  if (!Array.isArray(results)) {
    return [];
  }
  return [...results].sort((a, b) => getSortWeight(a) - getSortWeight(b));
}

export function executePhase1(csvData, primaryData) {
  if (!Array.isArray(csvData) || csvData.length < 2) {
    throw new Error("Data mentah tidak sah.");
  }

  const headers = csvData[0];
  if (!Array.isArray(headers)) {
    throw new Error("Baris pengepala fail tidak sah.");
  }

  const nameColIndex = findColumnIndex(headers, "NAMA");
  const yearColIndex = findColumnIndex(headers, "TAHUN / TINGKATAN");
  const classColIndex = findColumnIndex(headers, "NAMA KELAS");

  if (nameColIndex === -1) {
    throw new Error("Lajur 'NAMA' tidak dijumpai dalam fail yang dimuat naik.");
  }

  const lookupMap = buildLookupDictionary(primaryData);
  const matchedResults = [];
  const unmatchedNames = [];
  const unmatchedRows = [];

  const stats = {
    total: 0,
    successPhase1: 0,
    failedPhase1: 0,
    duplicatePhase1: 0,
    successPhase2: 0,
    duplicatePhase2: 0,
    failedTotal: 0,
    success: 0,
    failed: 0,
  };

  for (let i = 1; i < csvData.length; i++) {
    const row = csvData[i];
    if (!Array.isArray(row) || row.length <= nameColIndex) {
      continue;
    }

    const rawNameCell = row[nameColIndex];
    if (rawNameCell === null || rawNameCell === undefined) {
      continue;
    }

    const rawName = String(rawNameCell).trim();
    if (!rawName) {
      continue;
    }

    stats.total++;
    const rawYear = formatOptionalCell(row, yearColIndex);
    const rawClass = formatOptionalCell(row, classColIndex);
    const searchName = normalizeName(rawName);
    const matchedRecords = searchName ? lookupMap.get(searchName) : null;

    if (matchedRecords) {
      if (matchedRecords.length === 1) {
        stats.successPhase1++;
        const matchedRecord = matchedRecords[0];
        matchedResults.push({
          originalName: rawName,
          tahunTingkatan: rawYear,
          namaKelas: rawClass,
          dbName: matchedRecord.nama_penuh || "-",
          email: matchedRecord.emel || "-",
          ou: formatOU(matchedRecord.ou),
          namaSekolah: matchedRecord.nama_sekolah || "-",
          kategori: matchedRecord.kategori || "-",
          status: STATUS_MATCH_SCHOOL,
          statusFlag: true,
        });
      } else {
        stats.duplicatePhase1++;
        matchedResults.push({
          originalName: rawName,
          tahunTingkatan: rawYear,
          namaKelas: rawClass,
          dbName: LABEL_DUPLICATE,
          email: "-",
          ou: "-",
          namaSekolah: `Terdapat ${matchedRecords.length} rekod nama yang sama`,
          kategori: "-",
          status: STATUS_DUPLICATE,
          statusFlag: false,
        });
      }
    } else {
      stats.failedPhase1++;
      if (searchName) {
        unmatchedNames.push(searchName);
      }
      unmatchedRows.push({
        rawName,
        rawYear,
        rawClass,
        searchName,
      });
    }
  }

  stats.success = stats.successPhase1;
  stats.failed = stats.total - stats.success;

  return {
    matchedResults,
    unmatchedNames,
    unmatchedRows,
    stats,
  };
}

export function executePhase2(
  unmatchedRows,
  fallbackData,
  currentResults,
  currentStats,
) {
  const lookupMap = buildLookupDictionary(fallbackData);
  const finalResults = Array.isArray(currentResults) ? [...currentResults] : [];
  const rows = Array.isArray(unmatchedRows) ? unmatchedRows : [];
  const stats = {
    ...currentStats,
    successPhase2: 0,
    duplicatePhase2: 0,
    failedTotal: 0,
  };

  for (const item of rows) {
    const matchedRecords = item.searchName
      ? lookupMap.get(item.searchName)
      : null;

    if (matchedRecords) {
      if (matchedRecords.length === 1) {
        stats.successPhase2++;
        const matchedRecord = matchedRecords[0];
        finalResults.push({
          originalName: item.rawName,
          tahunTingkatan: item.rawYear,
          namaKelas: item.rawClass,
          dbName: matchedRecord.nama_penuh || "-",
          email: matchedRecord.emel || "-",
          ou: formatOU(matchedRecord.ou),
          namaSekolah: matchedRecord.nama_sekolah || "-",
          kategori: matchedRecord.kategori || "-",
          status: STATUS_MATCH_GLOBAL,
          statusFlag: true,
        });
      } else {
        stats.duplicatePhase2++;
        stats.failedTotal++;
        finalResults.push({
          originalName: item.rawName,
          tahunTingkatan: item.rawYear,
          namaKelas: item.rawClass,
          dbName: LABEL_DUPLICATE,
          email: "-",
          ou: "-",
          namaSekolah: `Terdapat ${matchedRecords.length} rekod nama yang sama di peringkat negeri`,
          kategori: "-",
          status: STATUS_DUPLICATE,
          statusFlag: false,
        });
      }
    } else {
      stats.failedTotal++;
      finalResults.push({
        originalName: item.rawName,
        tahunTingkatan: item.rawYear,
        namaKelas: item.rawClass,
        dbName: LABEL_NOT_FOUND,
        email: "-",
        ou: "-",
        namaSekolah: "-",
        kategori: "-",
        status: STATUS_NOT_FOUND,
        statusFlag: false,
      });
    }
  }

  stats.success = stats.successPhase1 + stats.successPhase2;
  stats.failed = stats.total - stats.success;

  return { results: finalResults, stats };
}
