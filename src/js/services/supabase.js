import { loadAppConfig } from "../config.js";

let supabaseClient = null;

export const initSupabaseClient = async () => {
  if (supabaseClient) {
    return supabaseClient;
  }

  const env = await loadAppConfig();

  supabaseClient = window.supabase.createClient(
    env.SUPABASE_URL,
    env.SUPABASE_ANON_KEY,
    {
      db: {
        schema: env.SUPABASE_SCHEMA,
      },
    },
  );

  return supabaseClient;
};

export const getSupabaseClient = () => supabaseClient;

export const checkSupabaseConnection = async () => {
  try {
    const client = await initSupabaseClient();
    const { error } = await client
      .from("delima_data_sekolah")
      .select("kod_sekolah")
      .limit(1);

    if (error) {
      console.error("Ralat Sambungan Supabase:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Ralat Kritikal Sistem Supabase:", err);
    return false;
  }
};

export const fetchSchoolsList = async () => {
  try {
    const client = await initSupabaseClient();
    const { data, error } = await client
      .from("delima_data_sekolah")
      .select("kod_sekolah, kod_ou, nama_sekolah")
      .order("nama_sekolah", { ascending: true });

    if (error)
      throw new Error(`Gagal menarik senarai sekolah: ${error.message}`);
    return data || [];
  } catch (err) {
    console.error("Ralat Fetch Schools:", err);
    throw err;
  }
};

export const fetchDelimaDataByOU = async (kodSekolah) => {
  try {
    const normalizedCode = String(kodSekolah || "")
      .trim()
      .toUpperCase();
    if (!normalizedCode) throw new Error("Parameter kod sekolah diperlukan.");

    const client = await initSupabaseClient();
    const pageSize = 1000;
    const maxOffset = 4000;
    let offset = 0;
    let allRows = [];

    while (offset <= maxOffset) {
      const { data, error } = await client.rpc("padananid_data_sekolah", {
        p_kod_sekolah: normalizedCode,
        p_offset: offset,
        p_limit: pageSize,
      });

      if (error)
        throw new Error(
          `Gagal menarik data sekolah spesifik: ${error.message}`,
        );

      const rows = Array.isArray(data) ? data : [];
      if (rows.length === 0) break;

      allRows = allRows.concat(rows);
      if (rows.length < pageSize) break;
      offset += pageSize;
    }

    return allRows;
  } catch (err) {
    console.error("Ralat Fetch Data By OU:", err);
    throw err;
  }
};

export const fetchFallbackData = async (unmatchedNames, kodSekolah) => {
  try {
    if (!Array.isArray(unmatchedNames) || unmatchedNames.length === 0)
      return [];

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

    if (uniqueNames.length === 0) return [];

    const normalizedExcludeCode = String(kodSekolah || "")
      .trim()
      .toUpperCase();
    const client = await initSupabaseClient();
    const allFallbackData = [];
    const seenEmails = new Set();
    const chunkSize = 25;

    for (let i = 0; i < uniqueNames.length; i += chunkSize) {
      const chunk = uniqueNames.slice(i, i + chunkSize);

      const { data, error } = await client.rpc("padananid_cari_fallback", {
        p_names: chunk,
        p_exclude_kod_sekolah: normalizedExcludeCode || null,
      });

      if (error) {
        console.warn("Amaran Fallback Fetch (RPC):", error.message);
        continue;
      }

      const rows = Array.isArray(data) ? data : [];
      for (const row of rows) {
        const emailKey = String(row.emel || "")
          .trim()
          .toLowerCase();
        if (emailKey) {
          if (seenEmails.has(emailKey)) continue;
          seenEmails.add(emailKey);
        }
        allFallbackData.push(row);
      }
    }

    return allFallbackData;
  } catch (err) {
    console.error("Ralat Kritikal Fallback Fetch:", err);
    return [];
  }
};
