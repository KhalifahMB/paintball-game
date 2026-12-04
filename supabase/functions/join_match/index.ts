// NOTE: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are AUTO-INJECTED by Supabase in Edge Functions.
// DO NOT run: supabase secrets set SUPABASE_... — it will fail with 'Env name cannot start with SUPABASE_'
// Just deploy: supabase functions deploy join_match
// POST /functions/v1/join_match
// Body: { match_id, player_token } + header x-player-token
// First non-creator to tap link becomes Player 2 permanently. If both seats filled and token matches neither -> MATCH_FULL (client redirects home).
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'
import { corsHeaders, handleOptions } from '../_shared/cors.ts'

serve(async (req) => {
  const opt = handleOptions(req); if (opt) return opt
  try {
    const body = await req.json().catch(()=>({}))
    const token = req.headers.get('x-player-token') || body.player_token
    const match_id = body.match_id
    if (!token || !match_id) return new Response(JSON.stringify({ error: 'MISSING_PARAMS' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: m, error } = await supabase.from('matches').select('*').eq('id', match_id).single()
    if (error || !m) return new Response(JSON.stringify({ error: 'MATCH_NOT_FOUND' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    if (m.player1_token === token) return new Response(JSON.stringify({ seat: 'player1', status: m.status }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    if (m.player2_token === token) return new Response(JSON.stringify({ seat: 'player2', status: m.status }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    if (m.player2_token) return new Response(JSON.stringify({ error: 'MATCH_FULL', message: 'This match is full. Start your own 1v1.' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    // Claim P2 seat atomically — only if still empty
    const { error: updErr } = await supabase.from('matches').update({ player2_token: token, status: 'p2_to_move', updated_at: new Date().toISOString() }).eq('id', match_id).is('player2_token', null)
    if (updErr) throw updErr
    return new Response(JSON.stringify({ seat: 'player2', status: 'p2_to_move' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e.message || e) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
})
