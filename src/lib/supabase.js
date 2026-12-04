import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anon) {
  console.warn(
    '[Paintball] Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Copy .env.example to .env',
  );
}

// Single client for the whole app. RLS + Edge Functions enforce auth — never trust the client.
// FIX: No custom global headers. A custom header forces CORS preflight,
// and if Edge Function doesn't list it, browser blocks: "x-paintball-client is not allowed"
export const supabase = createClient(url, anon, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export function isSupabaseConfigured() {
  return Boolean(url && anon && !url.includes('YOUR-PROJECT'));
}
