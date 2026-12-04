// NOTE: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are AUTO-INJECTED by Supabase in Edge Functions.
// DO NOT run: supabase secrets set SUPABASE_... — it will fail with 'Env name cannot start with SUPABASE_'
// Just deploy: supabase functions deploy create_match
// POST /functions/v1/create_match
// Body: { player_token } + header x-player-token
// Creates a match, caller becomes Player 1. Returns { match_id, status }
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'
import { corsHeaders, handleOptions } from '../_shared/cors.ts'

serve(async (req) => {
  const opt = handleOptions(req); if (opt) return opt
  try {
    const body = await req.json().catch(()=>({}))
    const token = req.headers.get('x-player-token') || body.player_token
    if (!token) return new Response(JSON.stringify({ error: 'MISSING_TOKEN' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data, error } = await supabase.from('matches').insert({ player1_token: token, status: 'waiting_for_p2', current_round: 1 }).select('id').single()
    if (error) throw error
    return new Response(JSON.stringify({ match_id: data.id, status: 'waiting_for_p2' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e.message || e) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
})
