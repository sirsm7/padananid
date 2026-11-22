export async function onRequestGet(context) {
    const env = context.env || {};

    const payload = {
        SUPABASE_URL: (env.SUPABASE_URL || '').trim(),
        SUPABASE_ANON_KEY: (env.SUPABASE_ANON_KEY || '').trim(),
        SUPABASE_SCHEMA: (env.SUPABASE_SCHEMA || 'delima_data').trim()
    };

    return new Response(JSON.stringify(payload), {
        status: 200,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
        }
    });
}