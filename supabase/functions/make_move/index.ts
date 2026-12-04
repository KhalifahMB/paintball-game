// NOTE: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are AUTO-INJECTED by Supabase in Edge Functions.
// DO NOT run: supabase secrets set SUPABASE_... — it will fail with 'Env name cannot start with SUPABASE_'
// Just deploy: supabase functions deploy make_move
// POST /functions/v1/make_move
// Body: { match_id, round_number, hide (1-3), shot (1-3), player_token } + header x-player-token
// Server verifies: 1) token == P1 or P2, 2) it is that player's turn, 3) round not already resolved.
// P2 moves FIRST for each round, then P1. When both moves exist, resolve hits, update hearts, advance round or finish.
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'
import { corsHeaders, handleOptions } from '../_shared/cors.ts'

serve(async (req) => {
  const opt = handleOptions(req); if (opt) return opt
  try {
    const body = await req.json().catch(()=>({}))
    const token = req.headers.get('x-player-token') || body.player_token
    const { match_id, round_number, hide, shot } = body
    if (!token || !match_id || !round_number || ![1,2,3].includes(hide) || ![1,2,3].includes(shot))
      return new Response(JSON.stringify({ error: 'INVALID_PARAMS' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: m, error } = await supabase.from('matches').select('*').eq('id', match_id).single()
    if (error || !m) return new Response(JSON.stringify({ error: 'MATCH_NOT_FOUND' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    if (m.status === 'finished') return new Response(JSON.stringify({ error: 'MATCH_FINISHED' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    const isP1 = m.player1_token === token
    const isP2 = m.player2_token === token
    if (!isP1 && !isP2) return new Response(JSON.stringify({ error: 'NOT_A_PLAYER' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

    // Find or create round row
    let { data: r } = await supabase.from('rounds').select('*').eq('match_id', match_id).eq('round_number', round_number).maybeSingle()
    if (!r) {
      const { data: created, error: cErr } = await supabase.from('rounds').insert({ match_id, round_number }).select('*').single()
      if (cErr) throw cErr; r = created
    }
    if (r.resolved_at) return new Response(JSON.stringify({ error: 'ROUND_ALREADY_RESOLVED' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

    // Turn check: P2 first, then P1
    if (isP2) {
      if (r.p2_hide !== null) return new Response(JSON.stringify({ error: 'ALREADY_MOVED' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
      const { error: uErr } = await supabase.from('rounds').update({ p2_hide: hide, p2_shot: shot }).eq('id', r.id)
      if (uErr) throw uErr
      await supabase.from('matches').update({ status: 'p1_to_move', current_round: round_number }).eq('id', match_id)
      return new Response(JSON.stringify({ ok: true, waiting_for: 'player1' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }
    // P1 move — must come after P2
    if (r.p2_hide === null) return new Response(JSON.stringify({ error: 'NOT_YOUR_TURN' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    if (r.p1_hide !== null) return new Response(JSON.stringify({ error: 'ALREADY_MOVED' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

    // Resolve
    const p1_hit = (hide === r.p2_hide) // Wait: P1 shot vs P2 hide — need to map correctly
    // Correct mapping: P1's shot (this move's `shot`) vs P2 hide, and P2's shot vs P1 hide (this move's `hide`)
    const p2_hit_correct = (r.p2_shot === hide)
    const p1_hit_correct = (shot === r.p2_hide)
    // p1_hit in DB means "P1 got hit" (P2 hit P1). Keep naming consistent with frontend: p1_hit = P1 got hit, p2_hit = P2 got hit
    const newP1Hits = m.p1_hits + (p2_hit_correct ? 1 : 0)
    const newP2Hits = m.p2_hits + (p1_hit_correct ? 1 : 0)
    const finished = newP1Hits >= 3 || newP2Hits >= 3
    const winner_token = finished ? (newP1Hits >= 3 && newP2Hits >= 3 ? m.player1_token : newP1Hits >= 3 ? m.player2_token : m.player1_token) : null

    const { error: ruErr } = await supabase.from('rounds').update({ p1_hide: hide, p1_shot: shot, p1_hit: p2_hit_correct, p2_hit: p1_hit_correct, resolved_at: new Date().toISOString() }).eq('id', r.id)
    if (ruErr) throw ruErr
    await supabase.from('matches').update({ p1_hits: newP1Hits, p2_hits: newP2Hits, current_round: finished ? round_number : round_number + 1, status: finished ? 'finished' : 'p2_to_move_after_recap', winner_token }).eq('id', match_id)

    return new Response(JSON.stringify({ ok: true, resolved: true, p1_hit: p2_hit_correct, p2_hit: p1_hit_correct, p1_hits: newP1Hits, p2_hits: newP2Hits, current_round: finished ? round_number : round_number + 1, finished, winner_token }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e.message || e) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
})
