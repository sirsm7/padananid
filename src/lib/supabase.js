import { createClient } from "@supabase/supabase-js";
import { loadAppConfig } from "./config.js";

let supabaseClient = null;
let initPromise = null;

async function getClient() {
  if (supabaseClient) {
    return supabaseClient;
  }

  if (initPromise) {
    return initPromise;
  }

  initPromise = loadAppConfig()
    .then((env) => {
      supabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
        db: {
          schema: env.SUPABASE_SCHEMA,
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });
      return supabaseClient;
    })
    .finally(() => {
      initPromise = null;
    });

  return initPromise;
}

export async function checkSupabaseConnection() {
  try {
    const client = await getClient();
    const { error } = await client
      .from("delima_data_sekolah")
      .select("kod_sekolah")
      .limit(1);

    if (error) {
      return {
        connected: false,
        error: error.message || "Gagal menyemak sambungan pangkalan data.",
      };
    }

    return { connected: true, error: null };
  } catch (err) {
    return {
      connected: false,
      error:
        err && err.message
          ? err.message
          : "Ralat rangkaian semasa menyambung ke pangkalan data.",
    };
  }
}

export async function fetchSchoolsList() {
  const client = await getClient();
  const { data, error } = await client
    .from("delima_data_sekolah")
    .select("kod_sekolah, kod_ou, nama_sekolah")
    .order("nama_sekolah", { ascending: true });

  if (error) {
    throw new Error(`Gagal menarik senarai sekolah: ${error.message}`);
  }

  return Array.isArray(data) ? data : [];
}

export async function fetchDelimaDataByOU(kodSekolah) {
  const normalizedCode = String(kodSekolah || "")
    .trim()
    .toUpperCase();
  if (!normalizedCode) {
    throw new Error("Parameter kod sekolah diperlukan.");
  }

  const client = await getClient();
  const pageSize = 1000;
  const maxOffset = 4000;
  let offset = 0;
  const allRows = [];

  while (offset <= maxOffset) {
    const { data, error } = await client.rpc("padananid_data_sekolah", {
      p_kod_sekolah: normalizedCode,
      p_offset: offset,
      p_limit: pageSize,
    });

    if (error) {
      throw new Error(`Gagal menarik data sekolah spesifik: ${error.message}`);
    }

    const rows = Array.isArray(data) ? data : [];
    if (rows.length === 0) {
      break;
    }

    for (const row of rows) {
      allRows.push(row);
    }

    if (rows.length < pageSize) {
      break;
    }

    offset += pageSize;
  }

  return allRows;
}

export async function fetchFallbackData(unmatchedNames, kodSekolah) {
  if (!Array.isArray(unmatchedNames) || unmatchedNames.length === 0) {
    return { rows: [], failedChunks: 0, totalChunks: 0, errors: [] };
  }

  const uniqueNames = [
    ...new Set(
      unmatchedNames
        .map((name) =>
          String(name || "")
            .replace(/[,()]/g, " ")
            .trim(),
        )
        .filter(
          (name) =>
            name.length <= 100 &&
            name.replace(/\s+/g, "").length >= 5 &&
            /[\p{L}\p{N}]{3,}/u.test(name),
        ),
    ),
  ];

  if (uniqueNames.length === 0) {
    return { rows: [], failedChunks: 0, totalChunks: 0, errors: [] };
  }

  const normalizedExcludeCode = String(kodSekolah || "")
    .trim()
    .toUpperCase();
  const client = await getClient();
  const allFallbackData = [];
  const seenEmails = new Set();
  const errors = [];
  const chunkSize = 25;
  const totalChunks = Math.ceil(uniqueNames.length / chunkSize);
  let failedChunks = 0;

  for (let i = 0; i < uniqueNames.length; i += chunkSize) {
    const chunk = uniqueNames.slice(i, i + chunkSize);
    const chunkNumber = Math.floor(i / chunkSize) + 1;

    const { data, error } = await client.rpc("padananid_cari_fallback", {
      p_names: chunk,
      p_exclude_kod_sekolah: normalizedExcludeCode || null,
    });

    if (error) {
      failedChunks++;
      errors.push(
        `Kumpulan ${chunkNumber}/${totalChunks}: ${error.message || "Ralat RPC carian global."}`,
      );
      continue;
    }

    const rows = Array.isArray(data) ? data : [];
    for (const row of rows) {
      if (!row || typeof row !== "object") {
        continue;
      }
      const emailKey = String(row.emel || "")
        .trim()
        .toLowerCase();
      if (emailKey) {
        if (seenEmails.has(emailKey)) {
          continue;
        }
        seenEmails.add(emailKey);
      }
      allFallbackData.push(row);
    }
  }

  if (failedChunks === totalChunks) {
    throw new Error(
      `Semua ${totalChunks} kumpulan carian global gagal: ${errors[0] || "Ralat RPC padananid_cari_fallback."}`,
    );
  }

  return {
    rows: allFallbackData,
    failedChunks,
    totalChunks,
    errors,
  };
}
