import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anon) {
  console.warn('[Paintball] Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Copy .env.example to .env')
}

// Single client for the whole app. RLS + Edge Functions enforce auth — never trust the client.
export const supabase = createClient(url, anon, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: {
    headers: { 'x-paintball-client': 'web-1.0' },
  },
})

export function isSupabaseConfigured() {
  return Boolean(url && anon && !url.includes('YOUR-PROJECT'))
}
