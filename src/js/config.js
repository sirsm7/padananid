const DEFAULT_SCHEMA = 'delima_data';

export const loadAppConfig = async () => {
    if (window.__ENV && window.__ENV.SUPABASE_URL && window.__ENV.SUPABASE_ANON_KEY) {
        return window.__ENV;
    }

    const response = await fetch('/api/config', {
        method: 'GET',
        headers: {
            'Accept': 'application/json'
        },
        cache: 'no-store'
    });

    if (!response.ok) {
        throw new Error(`Gagal memuatkan konfigurasi persekitaran (HTTP ${response.status}).`);
    }

    const rawConfig = await response.json();
    const supabaseUrl = (rawConfig.SUPABASE_URL || '').trim();
    const supabaseAnonKey = (rawConfig.SUPABASE_ANON_KEY || '').trim();
    const supabaseSchema = (rawConfig.SUPABASE_SCHEMA || DEFAULT_SCHEMA).trim() || DEFAULT_SCHEMA;

    if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error('Pemboleh ubah persekitaran SUPABASE_URL atau SUPABASE_ANON_KEY belum dikonfigurasikan di Cloudflare Pages.');
    }

    const frozenEnv = Object.freeze({
        SUPABASE_URL: supabaseUrl,
        SUPABASE_ANON_KEY: supabaseAnonKey,
        SUPABASE_SCHEMA: supabaseSchema
    });

    window.__ENV = frozenEnv;
    return frozenEnv;
};

export const getAppConfig = () => {
    if (!window.__ENV) {
        throw new Error('Konfigurasi aplikasi belum dimulakan. Sila panggil loadAppConfig() terlebih dahulu.');
    }
    return window.__ENV;
};