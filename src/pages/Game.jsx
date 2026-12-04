import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import Arena from '../components/Arena.jsx'
import Hearts from '../components/Hearts.jsx'
import Reveal from '../components/Reveal.jsx'
import Recap from '../components/Recap.jsx'
import Winner from '../components/Winner.jsx'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { getOrCreateToken, invokeFunction } from '../lib/auth.js'
import { sfx, isMuted, setMuted } from '../lib/sounds.js'
import { whatsappShareUrl, copyText, isWhatsAppBrowser, matchUrl } from '../lib/whatsapp.js'

// Game state machine: p2_pick -> p1_pick -> reveal -> recap -> next round -> finished
// Player 2 moves FIRST per spec. In bot mode bot is P2. In pass mode, device is passed.
// In link mode with Supabase, the server decides whose turn it is; this UI mirrors it.

export default function Game() {
  const { matchId } = useParams()
  const [sp] = useSearchParams()
  const mode = sp.get('mode') || 'bot' // bot | pass | link
  const nav = useNavigate()
  const [token] = useState(()=>getOrCreateToken())
  const [round, setRound] = useState(1)
  const [p1Hearts, setP1Hearts] = useState(3)
  const [p2Hearts, setP2Hearts] = useState(3)
  const [phase, setPhase] = useState(mode === 'link' && isSupabaseConfigured() ? 'joining' : 'p2_pick')
  const [seat, setSeat] = useState(null)
  const [p2Pick, setP2Pick] = useState({ hide: null, shot: null })
  const [p1Pick, setP1Pick] = useState({ hide: null, shot: null })
  // Local pick UI
  const [hide, setHide] = useState(null)
  const [shot, setShot] = useState(null)
  const [muted, setMutedState] = useState(isMuted())
  const [toast, setToast] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [lastReveal, setLastReveal] = useState(null)
  const [shake, setShake] = useState(false)
  const flash = (t) => { setToast(t); setTimeout(()=>setToast(''), 2400) }

  // Live Supabase realtime: subscribe to match + rounds so opponent moves appear instantly
  useEffect(() => {
    if (!isSupabaseConfigured() || mode !== 'link') return
    const ch = supabase.channel(`match-${matchId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'matches', filter: `id=eq.${matchId}` }, (payload) => {
        const m = payload.new
        if (!m) return
        setP1Hearts(3 - (m.p1_hits ?? 0)); setP2Hearts(3 - (m.p2_hits ?? 0))
        setRound(m.current_round ?? 1)
        if (m.status === 'finished') setPhase(current => current === 'reveal' ? current : 'finished')
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rounds', filter: `match_id=eq.${matchId}` }, (payload) => {
        const r = payload.new
        if (!r) return
        if (r.resolved_at) {
          setP1Pick({ hide: r.p1_hide, shot: r.p1_shot })
          setP2Pick({ hide: r.p2_hide, shot: r.p2_shot })
          setLastReveal({ p1_hit: r.p1_hit, p2_hit: r.p2_hit })
          setPhase('reveal')
        } else if (seat === 'player1' && r.p2_hide !== null && r.p2_hide !== undefined) {
          setRound(r.round_number)
          setP2Pick({ hide: r.p2_hide, shot: r.p2_shot })
          setPhase('p1_pick')
        }
      })
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [matchId, mode, seat])

  // Try to join as P2 when opening a link (live mode only). If full, server returns error and we redirect home.
  useEffect(() => {
    if (!isSupabaseConfigured() || mode !== 'link') return
    ;(async () => {
      try {
        const res = await invokeFunction(supabase, 'join_match', { match_id: matchId })
        if (res?.error === 'MATCH_FULL') { flash('This match is full. Start your own 1v1.'); setTimeout(()=>nav('/'), 1600); return }
        setSeat(res.seat)
        if (res.status === 'finished') {
          setPhase('finished')
        } else if (res.seat === 'player2') {
          setPhase(res.status === 'p1_to_move' ? 'waiting_p1' : 'p2_pick')
        } else if (res.status === 'p1_to_move') {
          const { data: match, error: matchError } = await supabase.from('matches').select('current_round').eq('id', matchId).single()
          if (matchError) throw matchError
          const { data: move, error: moveError } = await supabase.from('rounds').select('round_number,p2_hide,p2_shot').eq('match_id', matchId).eq('round_number', match.current_round).maybeSingle()
          if (moveError) throw moveError
          if (move) {
            setRound(move.round_number)
            setP2Pick({ hide: move.p2_hide, shot: move.p2_shot })
            setPhase('p1_pick')
          } else {
            setPhase('waiting_p2')
          }
        } else {
          setPhase('waiting_p2')
        }
      } catch (e) {
        if (String(e.message).includes('FULL')) { flash('This match is full. Start your own 1v1.'); setTimeout(()=>nav('/'), 1600) }
      }
    })()
  }, [matchId, mode, nav])

  function resetPick() { setHide(null); setShot(null) }

  async function submitP2Pick() {
    if (!hide || !shot) { flash('Pick 1 Hide + 1 Shot first'); return }
    sfx.shoot()
    const pick = { hide, shot }
    setP2Pick(pick); resetPick()
    if (mode === 'bot') {
      // Bot is P2 — in bot mode the human is P1, so bot pick was already made secretly at round start.
      // This branch is unused for bot; kept for clarity.
    }
    if (mode === 'link' && isSupabaseConfigured()) {
      try { setWaiting(true); await invokeFunction(supabase, 'make_move', { match_id: matchId, round_number: round, hide, shot }); setWaiting(false); setPhase('waiting_p1') } catch (e) { setWaiting(false); flash(e.message || 'Could not send move') ; return }
    }
    setPhase(mode === 'pass' ? 'pass_to_p1' : 'p1_pick')
  }

  async function submitP1Pick() {
    if (!hide || !shot) { flash('Pick 1 Hide + 1 Shot first'); return }
    sfx.shoot()
    const myPick = { hide, shot }
    setP1Pick(myPick)
    // Resolve reveal: P1 hide vs P2 shot, P2 hide vs P1 shot
    const p1GotHit = myPick.hide === p2Pick.shot
    const p2GotHit = p2Pick.hide === myPick.shot
    const nextP1 = p1Hearts - (p1GotHit ? 1 : 0)
    const nextP2 = p2Hearts - (p2GotHit ? 1 : 0)
    if (mode === 'link' && isSupabaseConfigured()) {
      try {
        const result = await invokeFunction(supabase, 'make_move', { match_id: matchId, round_number: round, hide, shot })
        if (result?.resolved) {
          setRound(result.current_round ?? round)
          setP1Hearts(3 - result.p1_hits); setP2Hearts(3 - result.p2_hits)
          setLastReveal({ p1_hit: result.p1_hit, p2_hit: result.p2_hit, myHide: hide, myShot: shot, oppHide: p2Pick.hide, oppShot: p2Pick.shot })
          if (result.p1_hit) { setShake(true); sfx.splat(); sfx.heart(); setTimeout(()=>setShake(false), 450) } else if (result.p2_hit) { sfx.splat() } else { sfx.dodge() }
          setPhase('reveal')
        }
      } catch (e) { flash(e.message || 'Move failed'); return }
      return
    }
    setLastReveal({ p1_hit: p1GotHit, p2_hit: p2GotHit, myHide: myPick.hide, myShot: myPick.shot, oppHide: p2Pick.hide, oppShot: p2Pick.shot })
    setP1Hearts(nextP1); setP2Hearts(nextP2)
    if (p1GotHit) { setShake(true); sfx.splat(); sfx.heart(); setTimeout(()=>setShake(false), 450) } else if (p2GotHit) { sfx.splat() } else { sfx.dodge() }
    setPhase('reveal')
    if (nextP1 <= 0 || nextP2 <= 0) { setTimeout(()=>{ if (nextP1 <= 0 && nextP2 <= 0) { /* tie: both lose, P1 wins on tie-break in this build */ } }, 100) }
  }

  // Bot: pick secretly at start of each round when phase is p2_pick and mode=bot
  useEffect(() => {
    if (mode !== 'bot' || phase !== 'p2_pick') return
    const botPick = { hide: 1 + Math.floor(Math.random()*3), shot: 1 + Math.floor(Math.random()*3) }
    setP2Pick(botPick)
    // In bot mode, human is P1 and picks immediately — skip visible P2 step
    setPhase('p1_pick')
  }, [mode, phase, round])

  // Pass mode: after reveal, show recap then next round starts with P2 again
  function nextAfterReveal() {
    if (p1Hearts <= 0 || p2Hearts <= 0) { setPhase('finished'); if (p2Hearts <= 0) sfx.win(); else sfx.lose(); return }
    if (mode === 'link') { setPhase(seat === 'player2' ? 'p2_pick' : 'waiting_p2'); return }
    setPhase('recap')
  }
  function nextRound() {
    setRound(r => r+1); resetPick(); setP1Pick({hide:null,shot:null}); setP2Pick({hide:null,shot:null}); setLastReveal(null)
    if (mode === 'bot') setPhase('p2_pick')
    else setPhase('p2_pick')
  }

  const isP2Turn = phase === 'p2_pick'
  const isP1Turn = phase === 'p1_pick'
  const currentLabel = phase === 'p2_pick' ? (mode==='bot' ? 'Bot is hiding…' : 'Player 2 — Pick Hide + Shot') : phase === 'p1_pick' ? 'Player 1 — Pick Hide + Shot' : phase === 'pass_to_p1' ? 'Pass to Player 1' : phase === 'waiting_p1' ? 'Waiting for Player 1…' : phase === 'waiting_p2' ? 'Waiting for Player 2…' : phase === 'joining' ? 'Joining match…' : phase === 'reveal' ? 'Reveal!' : phase === 'recap' ? 'Recap' : 'Finished'
  const won = p2Hearts <= 0 // In bot mode, human is P1, so if P2 hearts 0, human wins. In pass mode, P1 is the second picker — winner label handled below
  const winnerText = mode === 'bot' ? (won ? 'You Win!' : 'Bot Wins') : p1Hearts <= 0 && p2Hearts <= 0 ? 'Draw!' : p1Hearts <= 0 ? 'Player 2 Wins!' : 'Player 1 Wins!'

  return (
    <div className={`min-h-[100dvh] bg-gradient-to-b from-[#BFE6F5] via-[#D6F0FF] to-[#8BC34A] pb-5 ${shake ? 'animate-shake' : ''}`}>
      <div className="max-w-[430px] mx-auto px-3 pt-3">
        {/* Top bar */}
        <div className="bg-white/90 backdrop-blur rounded-[22px] px-3 py-2.5 shadow flex items-center justify-between gap-2">
          <Hearts hearts={p1Hearts} label="You" isYou justLost={shake} />
          <div className="text-center">
            <div className="bg-[#1A1A1A] text-white text-[11px] font-black px-2.5 py-1 rounded-full">ROUND {round}</div>
            <div className="text-[10px] font-bold text-black/50 mt-0.5">{mode === 'link' ? 'LINK • ' : mode === 'pass' ? 'PASS • ' : 'BOT • '}{currentLabel}</div>
          </div>
          <div className="flex items-center gap-1.5">
            <Hearts hearts={p2Hearts} label="Opp" />
            <button onClick={()=>{ const v=!muted; setMutedState(v); setMuted(v) }} className="w-9 h-9 rounded-full bg-black/5 flex items-center justify-center text-[16px]">{muted ? '🔇' : '🔊'}</button>
          </div>
        </div>

        {isWhatsAppBrowser() ? (
          <div className="mt-2 bg-[#25D366]/15 border border-[#25D366]/30 rounded-xl px-3 py-1.5 text-[12px] font-bold text-[#0B6B2E]">✓ In WhatsApp — share links stay inside WhatsApp</div>
        ) : (
          <div className="mt-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 text-[12px] font-semibold text-amber-800">You are not in WhatsApp in-app browser — you can still play. Share via WhatsApp below.</div>
        )}

        {/* Pass screen */}
        {phase === 'pass_to_p1' && (
          <div className="mt-3 bg-[#1A1A1A] text-white rounded-[28px] p-6 text-center shadow-game">
            <div className="text-[48px]">🙈</div>
            <h2 className="font-display text-[26px] font-extrabold">Pass to Player 1</h2>
            <p className="text-white/70 font-semibold text-[14px] mt-1">Player 2 — look away! Player 1, your picks are hidden from Player 2.</p>
            <button onClick={()=>{ resetPick(); setPhase('p1_pick') }} className="mt-4 w-full min-h-[56px] rounded-2xl bg-accent text-black font-display font-extrabold text-[18px]">I am Player 1 → Pick Now</button>
          </div>
        )}

        {/* Picking */}
        {(isP2Turn || isP1Turn) && (
          <div className="mt-3">
            <div className="bg-white rounded-2xl px-3 py-2 mb-2 flex justify-between items-center shadow-sm">
              <span className="font-black text-[13px]">{isP2Turn ? 'Player 2 — Hide + Shoot (hidden)' : 'Player 1 — Hide + Shoot (hidden)'}</span>
              <span className="text-[12px] font-bold text-black/50">{hide && shot ? 'Ready ✓' : `${hide ? 'Hide ✓' : 'Hide ?'} • ${shot ? 'Shot ✓' : 'Shot ?'}`}</span>
            </div>
            <Arena hide={hide} shot={shot} onHide={(v)=>{setHide(v); sfx.select()}} onShot={(v)=>{setShot(v); sfx.select()}} />
            <button onClick={isP2Turn ? submitP2Pick : submitP1Pick} disabled={!hide || !shot} className="mt-3 w-full min-h-[60px] rounded-[22px] bg-accent font-display font-extrabold text-[20px] shadow-game active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed">
              {isP2Turn ? 'Send → Pass to Player 1' : '🔒 Lock In • Reveal!'}
            </button>
            <p className="text-center text-[12px] font-bold text-black/50 mt-2">Aim and move • Picks are hidden until reveal</p>
          </div>
        )}

        {phase === 'waiting_p2' && (
          <div className="mt-3 bg-white rounded-[28px] p-6 text-center shadow-game">
            <div className="animate-pulse text-[28px]">⏳</div><h3 className="font-display text-[20px] font-extrabold mt-1">Waiting for Player 2…</h3><p className="text-[13px] font-semibold text-black/60">Share the link so Player 2 can make the first move.</p>
            <div className="mt-3 flex gap-2"><a href={whatsappShareUrl(matchId, round)} target="_blank" rel="noreferrer" className="flex-1 bg-[#25D366] text-white rounded-xl py-3 font-bold text-[14px]">Send to WhatsApp</a><button onClick={async()=>{ const ok=await copyText(matchUrl(matchId, round)); flash(ok?'Link copied!':'Copy failed') }} className="bg-black/5 rounded-xl px-4 font-bold">Copy Link</button></div>
          </div>
        )}

        {phase === 'waiting_p1' && (
          <div className="mt-3 bg-white rounded-[28px] p-6 text-center shadow-game">
            <div className="animate-pulse text-[28px]">⏳</div><h3 className="font-display text-[20px] font-extrabold mt-1">Waiting for Player 1…</h3><p className="text-[13px] font-semibold text-black/60">Share the link so they can move.</p>
            <div className="mt-3 flex gap-2"><a href={whatsappShareUrl(matchId, round)} target="_blank" rel="noreferrer" className="flex-1 bg-[#25D366] text-white rounded-xl py-3 font-bold text-[14px]">Send to WhatsApp</a><button onClick={async()=>{ const ok=await copyText(matchUrl(matchId, round)); flash(ok?'Link copied!':'Copy failed') }} className="bg-black/5 rounded-xl px-4 font-bold">Copy Link</button></div>
          </div>
        )}

        {phase === 'reveal' && lastReveal && (
          <div className="mt-3">
            <Reveal round={round} myHide={p1Pick.hide} myShot={p1Pick.shot} oppHide={p2Pick.hide} oppShot={p2Pick.shot} iGotHit={lastReveal.p1_hit} iHitOpp={lastReveal.p2_hit} onNext={nextAfterReveal} isFinished={p1Hearts<=0 || p2Hearts<=0} />
          </div>
        )}

        {phase === 'recap' && lastReveal && (
          <div className="mt-3">
            <Recap text={`${lastReveal.p2_hit ? 'You hit them! ' : 'You missed. '}${lastReveal.p1_hit ? 'You got hit. ' : 'You dodged! '} Score — You: ${p1Hearts} ❤️ • Opp: ${p2Hearts} ❤️`} onContinue={nextRound} />
          </div>
        )}

        {phase === 'finished' && (
          <div className="mt-3">
            <Winner won={mode==='bot' ? p2Hearts<=0 : p1Hearts>0} onPlayAgain={()=>{ const id=crypto.randomUUID(); nav(`/m/${id}?mode=${mode}`); window.location.reload() }} onHome={()=>nav('/')} />
            <p className="text-center font-bold mt-2 text-[13px]">{winnerText} • Final — You {p1Hearts} : {p2Hearts} Opp</p>
          </div>
        )}

        {/* Share bar */}
        <div className="mt-3 flex gap-2">
          <a href={whatsappShareUrl(matchId, round)} target="_blank" rel="noreferrer" className="flex-1 text-center bg-[#25D366] text-white rounded-2xl py-3.5 font-bold shadow">Send to WhatsApp</a>
          <button onClick={async()=>{ const ok=await copyText(matchUrl(matchId, round)); flash(ok?'Link copied!':'Copy failed') }} className="bg-white rounded-2xl px-4 font-bold shadow">Copy Link</button>
          <button onClick={()=>nav('/')} className="bg-white rounded-2xl px-4 font-bold shadow">Home</button>
        </div>
        <p className="text-center text-[11px] font-semibold text-black/40 mt-2">Match {matchId.slice(0,8)} • Mode {mode} • {seat ? `Joined as ${seat === 'player1' ? 'Player 1' : 'Player 2'}` : 'Joining…'} • Token {token.slice(0,8)}…</p>
        {toast && <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#1A1A1A] text-white px-4 py-2 rounded-full text-[13px] font-bold shadow z-50">{toast}</div>}
      </div>
    </div>
  )
}
