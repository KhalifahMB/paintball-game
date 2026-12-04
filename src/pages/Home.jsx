import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getOrCreateToken } from '../lib/auth.js'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { invokeFunction } from '../lib/auth.js'
import { matchUrl, whatsappShareUrl, copyText } from '../lib/whatsapp.js'

export default function Home() {
  const nav = useNavigate()
  const [matches, setMatches] = useState([])
  const [joinCode, setJoinCode] = useState('')
  const [toast, setToast] = useState('')
  const [showLive, setShowLive] = useState(false)
  const [showHow, setShowHow] = useState(false)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    getOrCreateToken()
    try { setMatches(JSON.parse(localStorage.getItem('paintball_my_matches') || '[]')) } catch {}
  }, [])

  const flash = (t) => { setToast(t); setTimeout(()=>setToast(''), 2200) }

  async function startMatch(mode) {
    setCreating(true)
    try {
      // Prefer real Supabase Edge Function if configured, fallback to local match for preview/offline
      if (isSupabaseConfigured()) {
        try {
          const data = await invokeFunction(supabase, 'create_match', {})
          const id = data.match_id || data.id
          saveLocal({ id, mode, created_at: new Date().toISOString(), p1_hits: 0, p2_hits: 0 })
          nav(`/m/${id}?mode=${mode}`)
          return
        } catch (e) { console.warn('create_match failed, using local match', e) }
      }
      const id = crypto.randomUUID()
      saveLocal({ id, mode, created_at: new Date().toISOString(), p1_hits: 0, p2_hits: 0 })
      nav(`/m/${id}?mode=${mode}`)
    } finally { setCreating(false) }
  }
  function saveLocal(m) {
    const next = [m, ...matches].slice(0, 10)
    setMatches(next)
    try { localStorage.setItem('paintball_my_matches', JSON.stringify(next)) } catch {}
  }

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#BFE6F5] via-[#D6F0FF] to-[#8BC34A] pb-6">
      <div className="max-w-[430px] mx-auto px-4 pt-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <span className="bg-white rounded-full px-3 py-1.5 text-[12px] font-black shadow">🎨 PAINTBALL</span>
          <button onClick={()=>setShowLive(true)} className="bg-[#1A1A1A] text-white rounded-full px-3 py-1.5 text-[12px] font-bold shadow">Go Live with Supabase →</button>
        </div>

        {/* Hero */}
        <div className="mt-4 bg-white rounded-[28px] p-4 shadow-game border-[3px] border-white overflow-hidden relative">
          <div className="flex gap-3">
            <div className="flex-1">
              <h1 className="font-display text-[38px] leading-[0.95] font-extrabold">PAINTBALL<br/><span className="text-paintPink">1v1</span> <span className="text-[22px]">in WhatsApp</span></h1>
              <p className="text-[13.5px] font-semibold text-black/60 mt-2 leading-snug">Hide, shoot, dodge. First to lose 3 hearts loses. No download, no sign-up.</p>
              <div className="flex gap-1.5 mt-3 text-[11px] font-bold">
                <span className="bg-[#FFF8E1] border border-accent/40 rounded-full px-2 py-1">⚡ 30-sec rounds</span>
                <span className="bg-[#E3F2FD] rounded-full px-2 py-1">👥 1v1 only</span>
              </div>
            </div>
            <img src="/soldier.png" alt="Soldier" className="w-[108px] h-[118px] object-cover rounded-2xl border-2 border-accent shadow animate-float bg-white" />
          </div>
          <img src="/arena.jpg" alt="" className="mt-3 w-full h-[108px] object-cover rounded-2xl" />
          <div className="absolute -top-2 -right-2 rotate-12 bg-accent text-[11px] font-black px-2.5 py-1 rounded-full shadow">NEW • 1v1</div>
        </div>

        {!isSupabaseConfigured() && (
          <div className="mt-3 bg-[#FFF3CD] border border-accent rounded-2xl px-3 py-2.5 text-[12.5px] font-semibold">⚠️ Preview mode — Supabase not configured. Set <b>.env</b> from <b>.env.example</b> to play across different phones. Bot + Pass & Play work now.</div>
        )}

        {/* Modes */}
        <div className="mt-4 grid gap-3">
          <button disabled={creating} onClick={()=>startMatch('bot')} className="bg-[#1A1A1A] text-white rounded-[24px] p-4 text-left shadow-game active:scale-[0.98] flex items-center justify-between">
            <span><span className="block font-display text-[20px] font-extrabold">🤖 Quick Match vs Bot</span><span className="block text-[12.5px] text-white/70 font-semibold">Instant. Bot picks first, hidden. You pick, reveal.</span></span>
            <span className="text-[22px]">→</span>
          </button>
          <button disabled={creating} onClick={()=>startMatch('pass')} className="bg-white rounded-[24px] p-4 text-left shadow-game active:scale-[0.98] flex items-center justify-between border-2 border-black/5">
            <span><span className="block font-display text-[20px] font-extrabold">👥 2 Players • This Phone</span><span className="block text-[12.5px] text-black/60 font-semibold">Pass & Play. Player 2 picks first, then Player 1.</span></span>
            <span className="text-[22px]">→</span>
          </button>
          <button disabled={creating} onClick={()=>startMatch('link')} className="bg-accent rounded-[24px] p-4 text-left shadow-game active:scale-[0.98] flex items-center justify-between">
            <span><span className="block font-display text-[20px] font-extrabold">💬 Friend Link • WhatsApp</span><span className="block text-[12.5px] font-semibold text-black/70">Create link, share in WhatsApp. First tapper becomes Player 2.</span></span>
            <span className="text-[22px]">→</span>
          </button>
        </div>

        {/* Join */}
        <div className="mt-3 bg-white rounded-[24px] p-4 shadow">
          <div className="font-display font-extrabold text-[16px]">Join with Match Code / Link</div>
          <div className="flex gap-2 mt-2">
            <input value={joinCode} onChange={e=>setJoinCode(e.target.value)} placeholder="Paste match_id or full link" className="flex-1 min-w-0 rounded-xl border-2 border-black/10 px-3 py-3 text-[14px] font-semibold outline-none focus:border-paintBlue" />
            <button onClick={()=>{ const id = joinCode.split('/m/').pop().split('?')[0].trim(); if(id) nav(`/m/${id}?mode=link`); else flash('Paste a match link first') }} className="bg-paintBlue text-white rounded-xl px-4 font-bold min-h-[48px]">Join</button>
          </div>
          <p className="text-[12px] text-black/50 font-semibold mt-2">Tip: If your friend sent a link, just tap it — it opens the game directly.</p>
        </div>

        {/* How to play */}
        <button onClick={()=>setShowHow(v=>!v)} className="mt-3 w-full bg-white/80 rounded-2xl px-4 py-3 text-left font-bold flex justify-between shadow-sm">❓ How to play <span>{showHow ? '−' : '+'}</span></button>
        {showHow && (
          <div className="mt-2 bg-white rounded-2xl p-4 text-[13.5px] font-semibold leading-relaxed shadow">
            <b>1.</b> Player 2 picks 1 Hide + 1 Shot first (hidden).<br/><b>2.</b> Player 1 picks Hide + Shot, taps Lock In.<br/><b>3.</b> Reveal: If your Hide == their Shot, you lose a heart. If your Shot == their Hide, they lose a heart.<br/><b>4.</b> First to lose 3 hearts loses. Good luck!
          </div>
        )}

        {/* My Matches */}
        {matches.length > 0 && (
          <div className="mt-4">
            <div className="font-display font-extrabold text-[16px] px-1">My Matches</div>
            <div className="mt-2 grid gap-2">
              {matches.map(m => (
                <div key={m.id} className="bg-white rounded-2xl p-3 shadow flex items-center justify-between gap-2">
                  <div className="min-w-0"><div className="font-bold text-[13px] truncate">Match {m.id.slice(0,8)} • {m.mode}</div><div className="text-[12px] text-black/50">{new Date(m.created_at).toLocaleString()}</div></div>
                  <button onClick={()=>nav(`/m/${m.id}?mode=${m.mode}`)} className="bg-[#1A1A1A] text-white rounded-xl px-3 py-2 text-[13px] font-bold shrink-0">Resume</button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex gap-2">
          <a href={whatsappShareUrl('demo',1)} target="_blank" rel="noreferrer" className="flex-1 text-center bg-[#25D366] text-white rounded-2xl py-3 font-bold shadow">Share Paintball on WhatsApp</a>
          <button onClick={async()=>{ const ok = await copyText(matchUrl('demo',1)); flash(ok ? 'Link copied!' : 'Copy failed') }} className="bg-white rounded-2xl px-4 font-bold shadow">Copy Link</button>
        </div>
        {toast && <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#1A1A1A] text-white px-4 py-2 rounded-full text-[13px] font-bold shadow z-50">{toast}</div>}
      </div>

      {/* Go Live modal */}
      {showLive && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-3" onClick={()=>setShowLive(false)}>
          <div className="bg-white rounded-[28px] max-w-[430px] w-full p-5 max-h-[88vh] overflow-auto" onClick={e=>e.stopPropagation()}>
            <div className="flex justify-between items-start"><h3 className="font-display text-[22px] font-extrabold leading-tight">Go Live with Supabase</h3><button onClick={()=>setShowLive(false)} className="text-[20px] leading-none">✕</button></div>
            <p className="text-[13.5px] font-semibold text-black/60 mt-1">This preview uses local matches. To play across different phones, follow README.md — it takes ~10 minutes.</p>
            <ol className="text-[13.5px] font-semibold mt-3 space-y-2 list-decimal pl-5">
              <li>Copy <code>.env.example</code> → <code>.env</code>, fill <code>VITE_SUPABASE_URL</code> + <code>VITE_SUPABASE_ANON_KEY</code></li>
              <li>Run SQL in <code>supabase/migrations/...</code> in Supabase SQL Editor</li>
              <li><code>supabase functions deploy create_match join_match make_move</code></li>
              <li><code>supabase secrets set SUPABASE_SERVICE_ROLE_KEY=...</code></li>
              <li>Deploy to Vercel, set <code>VITE_PUBLIC_URL</code> to your domain</li>
            </ol>
            <div className="mt-3 bg-black/5 rounded-xl p-3 text-[12px] font-mono break-all">Tables: matches, rounds<br/>Functions: create_match, join_match, make_move<br/>OG route: api/m/[match_id].js</div>
            <button onClick={()=>setShowLive(false)} className="mt-4 w-full min-h-[52px] rounded-2xl bg-[#1A1A1A] text-white font-bold">Got it</button>
          </div>
        </div>
      )}
    </div>
  )
}
