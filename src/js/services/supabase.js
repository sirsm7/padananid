import { loadAppConfig } from '../config.js';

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
                schema: env.SUPABASE_SCHEMA
            }
        }
    );

    return supabaseClient;
};

export const getSupabaseClient = () => supabaseClient;

export const checkSupabaseConnection = async () => {
    try {
        const client = await initSupabaseClient();
        const { error } = await client
            .from('delima_salinan_admin')
            .select('id')
            .limit(1);

        if (error) {
            console.error('Ralat Sambungan Supabase:', error.message);
            return false;
        }
        return true;
    } catch (err) {
        console.error('Ralat Kritikal Sistem Supabase:', err);
        return false;
    }
};

export const fetchSchoolsList = async () => {
    try {
        const client = await initSupabaseClient();
        const { data, error } = await client
            .from('delima_data_sekolah')
            .select('kod_sekolah, kod_ou, nama_sekolah')
            .order('nama_sekolah', { ascending: true });

        if (error) throw new Error(`Gagal menarik senarai sekolah: ${error.message}`);
        return data || [];
    } catch (err) {
        console.error('Ralat Fetch Schools:', err);
        throw err;
    }
};

export const fetchDelimaDataByOU = async (kodOU) => {
    try {
        if (!kodOU) throw new Error('Parameter kod OU diperlukan.');

        const client = await initSupabaseClient();
        const { data, error } = await client
            .from('delima_salinan_admin')
            .select('id, kod_sekolah, nama_sekolah, nama_penuh, emel, ou, kategori, status')
            .ilike('ou', `%${kodOU}%`);

        if (error) throw new Error(`Gagal menarik data sekolah spesifik: ${error.message}`);
        return data || [];
    } catch (err) {
        console.error('Ralat Fetch Data By OU:', err);
        throw err;
    }
};

export const fetchFallbackData = async (unmatchedNames, kodOU) => {
    try {
        if (!unmatchedNames || unmatchedNames.length === 0) return [];

        const client = await initSupabaseClient();
        let allFallbackData = [];
        const chunkSize = 25;

        for (let i = 0; i < unmatchedNames.length; i += chunkSize) {
            const chunk = unmatchedNames.slice(i, i + chunkSize);

            const orQueryString = chunk.map(name => {
                const wildcardName = name.replace(/[,()]/g, ' ').trim().replace(/\s+/g, '%');
                return `nama_penuh.ilike.%${wildcardName}%`;
            }).join(',');

            let query = client
                .from('delima_salinan_admin')
                .select('id, kod_sekolah, nama_sekolah, nama_penuh, emel, ou, kategori, status')
                .or(orQueryString);

            if (kodOU) {
                query = query.not('ou', 'ilike', `%${kodOU}%`);
            }

            const { data, error } = await query;

            if (error) {
                console.warn('Amaran Fallback Fetch (Wildcard OR):', error.message);
                continue;
            }

            if (data && data.length > 0) {
                allFallbackData = allFallbackData.concat(data);
            }
        }

        return allFallbackData;
    } catch (err) {
        console.error('Ralat Kritikal Fallback Fetch:', err);
        return [];
    }
};