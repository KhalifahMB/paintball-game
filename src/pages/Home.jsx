import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  ChevronDown,
  CircleHelp,
  Copy,
  MessageCircle,
  Paintbrush,
  TriangleAlert,
  UsersRound,
  Zap,
} from 'lucide-react';
import { getOrCreateToken, invokeFunction } from '../lib/auth.js';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { matchUrl, whatsappShareUrl, copyText } from '../lib/whatsapp.js';

export default function Home() {
  const nav = useNavigate();
  const [matches, setMatches] = useState([]);
  const [joinCode, setJoinCode] = useState('');
  const [toast, setToast] = useState('');
  const [showHow, setShowHow] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    getOrCreateToken();
    try {
      setMatches(
        JSON.parse(localStorage.getItem('paintball_my_matches') || '[]'),
      );
    } catch {}
  }, []);

  const flash = (t) => {
    setToast(t);
    setTimeout(() => setToast(''), 2200);
  };

  async function startMatch(mode) {
    setCreating(true);
    try {
      // Prefer real Supabase Edge Function if configured, fallback to local match for preview/offline
      if (isSupabaseConfigured()) {
        try {
          const data = await invokeFunction(supabase, 'create_match', {});
          const id = data.match_id || data.id;
          saveLocal({
            id,
            mode,
            created_at: new Date().toISOString(),
            p1_hits: 0,
            p2_hits: 0,
          });
          nav(`/m/${id}?mode=${mode}`);
          return;
        } catch (e) {
          console.warn('create_match failed, using local match', e);
        }
      }
      const id = crypto.randomUUID();
      saveLocal({
        id,
        mode,
        created_at: new Date().toISOString(),
        p1_hits: 0,
        p2_hits: 0,
      });
      nav(`/m/${id}?mode=${mode}`);
    } finally {
      setCreating(false);
    }
  }
  function saveLocal(m) {
    const next = [m, ...matches].slice(0, 10);
    setMatches(next);
    try {
      localStorage.setItem('paintball_my_matches', JSON.stringify(next));
    } catch {}
  }

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#BFE6F5] via-[#D6F0FF] to-[#8BC34A] pb-6">
      <div className="max-w-[430px] mx-auto px-4 pt-4">
        {/* Header */}
        <div className="flex items-center">
          <span className="inline-flex items-center gap-1.5 bg-white rounded-full px-3 py-1.5 text-[12px] font-black shadow">
            <Paintbrush size={14} aria-hidden="true" />
            PAINTBALL
          </span>
        </div>

        {/* Hero */}
        <div className="mt-4 bg-white rounded-[28px] p-4 shadow-game border-[3px] border-white overflow-hidden relative">
          <div className="flex gap-3">
            <div className="flex-1">
              <h1 className="font-display text-[38px] leading-[0.95] font-extrabold">
                PAINTBALL
                <br />
                <span className="text-paintPink">1v1</span>{' '}
                <span className="text-[22px]">in WhatsApp</span>
              </h1>
              <p className="text-[13.5px] font-semibold text-[#3F4752] mt-2 leading-snug">
                Choose a stack to hide behind and one to shoot at. Dodge their
                shot. First to lose 3 hearts loses.
              </p>
              <div className="flex gap-1.5 mt-3 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1 bg-[#FFF8E1] border border-accent/40 rounded-full px-2 py-1">
                  <Zap size={13} aria-hidden="true" />
                  30-sec rounds
                </span>
                <span className="inline-flex items-center gap-1 bg-[#E3F2FD] rounded-full px-2 py-1">
                  <UsersRound size={13} aria-hidden="true" />
                  1v1 only
                </span>
              </div>
            </div>
            <img
              src="/soldier.png"
              alt="Soldier"
              className="w-[108px] h-[118px] object-cover rounded-2xl border-2 border-accent shadow animate-float bg-white"
            />
          </div>
          <img
            src="/arena.jpg"
            alt=""
            className="mt-3 w-full h-[108px] object-cover rounded-2xl"
          />
        </div>

        {!isSupabaseConfigured() && (
          <div className="mt-3 flex items-start gap-2 bg-[#FFF3CD] border border-accent rounded-2xl px-3 py-2.5 text-[12.5px] font-semibold">
            <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
            Preview mode — Supabase not configured. Set <b>.env</b> from{' '}
            <b>.env.example</b> to play across different phones. Bot + Pass &
            Play work now.
            </span>
          </div>
        )}

        {/* Modes */}
        <div className="mt-4 grid gap-3">
          <button
            disabled={creating}
            onClick={() => startMatch('bot')}
            className="bg-[#1A1A1A] text-white rounded-[24px] p-4 text-left shadow-game active:scale-[0.98] flex items-center justify-between"
          >
            <span className="min-w-0 flex-1 pr-2">
              <span className="flex items-center gap-2 font-display text-[20px] font-extrabold">
                <Bot size={21} aria-hidden="true" />
                Quick Match vs Bot
              </span>
              <span className="block text-[12.5px] text-white/80 font-semibold">
                The bot hides and shoots first. You choose your hiding stack and
                shot target next.
              </span>
            </span>
            <ArrowRight size={21} className="shrink-0" aria-hidden="true" />
          </button>
          <button
            disabled={creating}
            onClick={() => startMatch('pass')}
            className="bg-white rounded-[24px] p-4 text-left shadow-game active:scale-[0.98] flex items-center justify-between border-2 border-black/5"
          >
            <span className="min-w-0 flex-1 pr-2">
              <span className="flex items-center gap-2 font-display text-[20px] font-extrabold">
                <UsersRound size={21} aria-hidden="true" />
                2 Players • This Phone
              </span>
              <span className="block text-[12.5px] text-[#3F4752] font-semibold">
                Player 2 chooses one stack to hide behind and one to shoot at.
                Then Player 1 picks.
              </span>
            </span>
            <ArrowRight size={21} className="shrink-0" aria-hidden="true" />
          </button>
          <button
            disabled={creating}
            onClick={() => startMatch('link')}
            className="bg-accent rounded-[24px] p-4 text-left shadow-game active:scale-[0.98] flex items-center justify-between"
          >
            <span className="min-w-0 flex-1 pr-2">
              <span className="flex items-center gap-2 font-display text-[20px] font-extrabold">
                <MessageCircle size={21} aria-hidden="true" />
                Friend Link • WhatsApp
              </span>
              <span className="block text-[12.5px] font-semibold text-[#30343B]">
                Create and share a link. Your friend joins as Player 2 and
                chooses first.
              </span>
            </span>
            <ArrowRight size={21} className="shrink-0" aria-hidden="true" />
          </button>
        </div>

        {/* Join */}
        <div className="mt-3 bg-white rounded-[24px] p-4 shadow">
          <div className="font-display font-extrabold text-[16px]">
            Join with Match Code / Link
          </div>
          <div className="flex gap-2 mt-2">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="Paste match ID or link"
              className="flex-1 min-w-0 rounded-xl border-2 border-black/10 px-3 py-3 text-[14px] font-semibold placeholder:text-[#475569] outline-none focus:border-paintBlue"
            />
            <button
              onClick={() => {
                const id = joinCode.split('/m/').pop().split('?')[0].trim();
                if (id) nav(`/m/${id}?mode=link`);
                else flash('Paste a match link first');
              }}
              className="bg-[#005A9C] text-white rounded-xl px-4 font-bold min-h-[48px] hover:bg-[#004879]"
            >
              Join
            </button>
          </div>
          <p className="text-[12px] text-[#475569] font-semibold mt-2">
            If your friend sent a link, open it directly to join.
          </p>
        </div>

        {/* How to play */}
        <button
          onClick={() => setShowHow((v) => !v)}
          className="mt-3 w-full bg-white/80 rounded-2xl px-4 py-3 text-left font-bold flex justify-between shadow-sm"
        >
          <span className="inline-flex items-center gap-2">
            <CircleHelp size={17} aria-hidden="true" />
            How to play
          </span>
          <ChevronDown
            size={18}
            className={`transition-transform ${showHow ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
        {showHow && (
          <div className="mt-2 bg-white rounded-2xl p-4 text-[13.5px] font-semibold leading-relaxed shadow">
            <b>1.</b> Player 2 chooses one stack to hide behind and one stack to
            shoot at. Their choices stay hidden.
            <br />
            <b>2.</b> Player 1 makes the same choices, then locks them in.
            <br />
            <b>3.</b> A shot hits if it matches the other player’s hiding stack.
            Each hit costs one heart.
            <br />
            <b>4.</b> The first player to lose all 3 hearts loses.
          </div>
        )}

        {/* My Matches */}
        {matches.length > 0 && (
          <div className="mt-4">
            <div className="font-display font-extrabold text-[16px] px-1">
              My Matches
            </div>
            <div className="mt-2 grid gap-2">
              {matches.map((m) => (
                <div
                  key={m.id}
                  className="bg-white rounded-2xl p-3 shadow flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[13px] truncate">
                      Match {m.id.slice(0, 8)} • {m.mode}
                    </div>
                    <div className="text-[12px] text-[#475569]">
                      {new Date(m.created_at).toLocaleString()}
                    </div>
                  </div>
                  <button
                    onClick={() => nav(`/m/${m.id}?mode=${m.mode}`)}
                    className="bg-[#1A1A1A] text-white rounded-xl px-3 py-2 text-[13px] font-bold shrink-0"
                  >
                    Resume
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex gap-2">
          <a
            href={whatsappShareUrl('demo', 1)}
            target="_blank"
            rel="noreferrer"
            className="flex-1 text-center bg-[#128C4A] text-white rounded-2xl py-3 font-bold shadow"
          >
            <MessageCircle size={16} className="mr-1 inline" aria-hidden="true" />
            Share Paintball on WhatsApp
          </a>
          <button
            onClick={async () => {
              const ok = await copyText(matchUrl('demo', 1));
              flash(ok ? 'Link copied!' : 'Copy failed');
            }}
            className="bg-white rounded-2xl px-4 font-bold shadow"
          >
            <Copy size={15} className="mr-1 inline" aria-hidden="true" />
            Copy Link
          </button>
        </div>
        {toast && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#1A1A1A] text-white px-4 py-2 rounded-full text-[13px] font-bold shadow z-50">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
