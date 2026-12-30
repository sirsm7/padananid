import Papa from "papaparse";
import * as XLSX from "xlsx";

const TEMPLATE_BASE_NAME = "Contoh_Templat_Padanan_ID_DELIMa";

export const TEMPLATE_HEADERS = Object.freeze([
  "NAMA",
  "TAHUN / TINGKATAN",
  "NAMA KELAS",
]);

export const TEMPLATE_SAMPLE_ROWS = Object.freeze([
  Object.freeze(["PELAJAR CONTOH SATU BIN AHMAD", "TAHUN 4", "4 ARIF"]),
  Object.freeze(["SITI CONTOH BINTI RAHMAN", "TAHUN 6", "6 BESTARI"]),
  Object.freeze(["WEI MING CONTOH TAN", "TINGKATAN 1", "1 CERDIK"]),
  Object.freeze(["KAVITHA CONTOH A/P RAJAN", "TINGKATAN 3", "3 DEDIKASI"]),
  Object.freeze(["DANIEL CONTOH ANAK JUGAH", "TINGKATAN 5", "5 EHSAN"]),
]);

const TEMPLATE_GUIDE_ROWS = [
  ["Perkara", "Penerangan"],
  [
    "Helaian Data Utama",
    "Gunakan helaian pertama (Data_MOEIS) untuk memasukkan senarai nama.",
  ],
  [
    "NAMA (Wajib)",
    "Nama penuh murid atau guru mengikut data MOEIS atau DELIMa.",
  ],
  [
    "TAHUN / TINGKATAN (Pilihan)",
    "Contoh: TAHUN 4 atau TINGKATAN 1. Boleh dibiarkan kosong.",
  ],
  [
    "NAMA KELAS (Pilihan)",
    "Contoh: 4 ARIF atau 1 CERDIK. Boleh dibiarkan kosong.",
  ],
  [
    "Format Fail Disokong",
    ".CSV, .XLSX, dan .XLS (pengepala lajur tidak peka huruf besar/kecil).",
  ],
  [
    "Peringatan Privasi",
    "Padam semua baris contoh rekaan sebelum mengisi data sebenar sekolah anda.",
  ],
];

function triggerBlobDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const downloadLink = document.createElement("a");
  downloadLink.href = url;
  downloadLink.download = fileName;
  downloadLink.rel = "noopener";
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

function buildExportFileName(schoolCode) {
  const rawCode = String(schoolCode || "").trim() || "SEKOLAH";
  const safeCode = rawCode.replace(/[\\/:*?"<>|]/g, "").trim() || "SEKOLAH";

  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");

  return `${safeCode} ${yyyy}${mm}${dd} ${hh}${min}.csv`;
}

const EXCEL_READ_OPTIONS = Object.freeze({
  type: "array",
  sheets: 0,
  dense: true,
  cellFormula: false,
  cellHTML: false,
  cellText: false,
  cellDates: false,
  cellNF: false,
  cellStyles: false,
});

function yieldToBrowserFrame() {
  return new Promise((resolve) => {
    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(() => {
        window.setTimeout(resolve, 0);
      });
      return;
    }
    window.setTimeout(resolve, 0);
  });
}

function findHeaderIndex(headers, columnName) {
  const target = columnName.toUpperCase();
  return headers.findIndex(
    (header) =>
      header !== null &&
      header !== undefined &&
      String(header).trim().toUpperCase() === target,
  );
}

function compactSpreadsheetRows(rows) {
  if (!Array.isArray(rows) || rows.length < 2) {
    return rows;
  }

  const headers = rows[0];
  if (!Array.isArray(headers)) {
    return rows;
  }

  const nameColIndex = findHeaderIndex(headers, TEMPLATE_HEADERS[0]);
  if (nameColIndex === -1) {
    return rows;
  }

  const yearColIndex = findHeaderIndex(headers, TEMPLATE_HEADERS[1]);
  const classColIndex = findHeaderIndex(headers, TEMPLATE_HEADERS[2]);
  const compacted = [[...TEMPLATE_HEADERS]];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!Array.isArray(row) || row.length <= nameColIndex) {
      continue;
    }

    const rawName = row[nameColIndex];
    if (rawName === null || rawName === undefined) {
      continue;
    }

    const cleanName = String(rawName).trim();
    if (!cleanName) {
      continue;
    }

    const rawYear =
      yearColIndex !== -1 &&
      yearColIndex < row.length &&
      row[yearColIndex] !== null &&
      row[yearColIndex] !== undefined
        ? row[yearColIndex]
        : "";
    const rawClass =
      classColIndex !== -1 &&
      classColIndex < row.length &&
      row[classColIndex] !== null &&
      row[classColIndex] !== undefined
        ? row[classColIndex]
        : "";

    compacted.push([cleanName, rawYear, rawClass]);
  }

  return compacted;
}

function parseCsvFile(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: false,
      skipEmptyLines: "greedy",
      complete: (results) => {
        const rows = results && Array.isArray(results.data) ? results.data : [];
        const errors =
          results && Array.isArray(results.errors) ? results.errors : [];

        if (rows.length === 0 && errors.length > 0) {
          reject(
            new Error(
              `Ralat menghurai fail CSV: ${errors[0].message || "format tidak sah."}`,
            ),
          );
          return;
        }

        if (rows.length === 0) {
          reject(
            new Error(`Fail CSV "${file.name}" tidak mengandungi baris data.`),
          );
          return;
        }

        resolve({
          rows: compactSpreadsheetRows(rows),
          fileType: "csv",
          sheetName: null,
        });
      },
      error: (err) => {
        reject(
          new Error(
            `Ralat CSV: ${err && err.message ? err.message : "gagal membaca fail."}`,
          ),
        );
      },
    });
  });
}

async function parseExcelFile(file) {
  const buffer = await file.arrayBuffer();
  const data = new Uint8Array(buffer);
  await yieldToBrowserFrame();
  let workbook;

  try {
    workbook = XLSX.read(data, EXCEL_READ_OPTIONS);
  } catch (err) {
    throw new Error(
      `Ralat Excel: ${err && err.message ? err.message : "gagal membaca fail Excel."}`,
    );
  }

  const sheetNames = Array.isArray(workbook.SheetNames)
    ? workbook.SheetNames
    : [];
  if (sheetNames.length === 0) {
    throw new Error(
      `Fail Excel "${file.name}" tidak mengandungi sebarang helaian kerja.`,
    );
  }

  const firstSheetName = sheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  if (!worksheet) {
    throw new Error(`Helaian pertama "${firstSheetName}" tidak dapat dibaca.`);
  }

  const rows = XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    blankrows: false,
    raw: true,
  });

  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error(
      `Helaian pertama "${firstSheetName}" dalam fail Excel kosong.`,
    );
  }

  return {
    rows: compactSpreadsheetRows(rows),
    fileType: "excel",
    sheetName: firstSheetName,
  };
}

export async function parseSpreadsheetFile(file) {
  if (!file) {
    throw new Error("Tiada fail dipilih untuk diproses.");
  }

  const fileName = String(file.name || "").toLowerCase();
  const isCsv = fileName.endsWith(".csv");
  const isExcel = fileName.endsWith(".xlsx") || fileName.endsWith(".xls");

  if (!isCsv && !isExcel) {
    throw new Error(
      `Penolakan Fail: "${file.name}" tidak disokong. Sila gunakan format .CSV atau Excel.`,
    );
  }

  if (file.size === 0) {
    throw new Error(
      `Fail "${file.name}" kosong dan tidak mempunyai kandungan.`,
    );
  }

  if (isCsv) {
    return parseCsvFile(file);
  }

  return parseExcelFile(file);
}

export function exportMatchResultsCsv(results, schoolCode) {
  if (!Array.isArray(results) || results.length === 0) {
    throw new Error("Tiada hasil padanan untuk dimuat turun.");
  }

  const exportFormat = results.map((row, index) => ({
    Bil: index + 1,
    "Nama MOEIS (Asal)": row.originalName,
    "Tahun / Tingkatan": row.tahunTingkatan || "-",
    "Nama Kelas": row.namaKelas || "-",
    "Nama DELIMa": row.dbName,
    "Emel DELIMa": row.email,
    "Kod OU (ID Sekolah)": row.ou,
    "Nama Sekolah": row.namaSekolah,
    Kategori: row.kategori,
    "Status Padanan": row.status,
  }));

  const csvString = Papa.unparse(exportFormat);
  const blob = new Blob(["\ufeff", csvString], {
    type: "text/csv;charset=utf-8;",
  });
  const fileName = buildExportFileName(schoolCode);

  triggerBlobDownload(blob, fileName);
  return fileName;
}

export function downloadTemplateCsv() {
  const csvString = Papa.unparse({
    fields: [...TEMPLATE_HEADERS],
    data: TEMPLATE_SAMPLE_ROWS.map((row) => [...row]),
  });
  const blob = new Blob(["\ufeff", csvString], {
    type: "text/csv;charset=utf-8;",
  });
  const fileName = `${TEMPLATE_BASE_NAME}.csv`;

  triggerBlobDownload(blob, fileName);
  return fileName;
}

export function downloadTemplateXlsx() {
  const workbook = XLSX.utils.book_new();
  const dataSheet = XLSX.utils.aoa_to_sheet([
    [...TEMPLATE_HEADERS],
    ...TEMPLATE_SAMPLE_ROWS.map((row) => [...row]),
  ]);
  dataSheet["!cols"] = [{ wch: 36 }, { wch: 20 }, { wch: 18 }];

  const guideSheet = XLSX.utils.aoa_to_sheet(TEMPLATE_GUIDE_ROWS);
  guideSheet["!cols"] = [{ wch: 28 }, { wch: 70 }];

  XLSX.utils.book_append_sheet(workbook, dataSheet, "Data_MOEIS");
  XLSX.utils.book_append_sheet(workbook, guideSheet, "Panduan");

  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const fileName = `${TEMPLATE_BASE_NAME}.xlsx`;

  triggerBlobDownload(blob, fileName);
  return fileName;
}
