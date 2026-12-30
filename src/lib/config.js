let cachedConfig = null;
let inFlightConfig = null;

const CONFIG_TIMEOUT_MS = 10000;

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

async function fetchRuntimeConfig() {
  let response;

  try {
    response = await fetch("/api/config", {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(CONFIG_TIMEOUT_MS),
    });
  } catch (err) {
    if (err && (err.name === "TimeoutError" || err.name === "AbortError")) {
      throw new Error(
        "Permintaan konfigurasi /api/config melebihi had masa 10 saat.",
      );
    }
    throw new Error(
      `Gagal menghubungi /api/config: ${err && err.message ? err.message : "ralat rangkaian."}`,
    );
  }

  let rawConfig = null;
  try {
    rawConfig = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error(
        `Gagal memuatkan konfigurasi persekitaran (HTTP ${response.status}).`,
      );
    }
    throw new Error("Respons /api/config bukan format JSON yang sah.");
  }

  const configBody =
    rawConfig && typeof rawConfig === "object" ? rawConfig : {};

  if (!response.ok) {
    if (configBody.error === "config_incomplete") {
      throw new Error(
        "Pemboleh ubah persekitaran SUPABASE_URL, SUPABASE_ANON_KEY atau SUPABASE_SCHEMA belum lengkap di Cloudflare Pages (config_incomplete).",
      );
    }
    throw new Error(
      `Gagal memuatkan konfigurasi persekitaran (HTTP ${response.status}).`,
    );
  }

  const supabaseUrl = String(configBody.SUPABASE_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const supabaseAnonKey = String(configBody.SUPABASE_ANON_KEY || "").trim();
  const supabaseSchema = String(configBody.SUPABASE_SCHEMA || "").trim();

  if (!supabaseUrl || !supabaseAnonKey || !supabaseSchema) {
    throw new Error(
      "Konfigurasi persekitaran daripada /api/config tidak lengkap (config_incomplete).",
    );
  }

  if (!isValidHttpUrl(supabaseUrl)) {
    throw new Error(
      "Nilai SUPABASE_URL daripada /api/config bukan URL yang sah.",
    );
  }

  return Object.freeze({
    SUPABASE_URL: supabaseUrl,
    SUPABASE_ANON_KEY: supabaseAnonKey,
    SUPABASE_SCHEMA: supabaseSchema,
  });
}

export async function loadAppConfig() {
  if (cachedConfig) {
    return cachedConfig;
  }

  if (inFlightConfig) {
    return inFlightConfig;
  }

  inFlightConfig = fetchRuntimeConfig()
    .then((config) => {
      cachedConfig = config;
      return config;
    })
    .finally(() => {
      inFlightConfig = null;
    });

  return inFlightConfig;
}
