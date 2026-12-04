import React, { useEffect, useState } from 'react';
import { ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import Arena from '../components/Arena.jsx';
import Hearts from '../components/Hearts.jsx';
import Reveal from '../components/Reveal.jsx';
import Recap from '../components/Recap.jsx';
import Winner from '../components/Winner.jsx';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { invokeFunction } from '../lib/auth.js';
import { sfx, isMuted, setMuted } from '../lib/sounds.js';
import { whatsappShareUrl, copyText, matchUrl } from '../lib/whatsapp.js';

// Game state machine: p2_pick -> p1_pick -> reveal -> recap -> next round -> finished
// Player 2 moves FIRST per spec. In bot mode bot is P2. In pass mode, device is passed.
// In link mode with Supabase, the server decides whose turn it is; this UI mirrors it.

export default function Game() {
  const { matchId } = useParams();
  const [sp] = useSearchParams();
  const mode = sp.get('mode') || 'bot'; // bot | pass | link
  const nav = useNavigate();
  const [round, setRound] = useState(1);
  const [p1Hearts, setP1Hearts] = useState(3);
  const [p2Hearts, setP2Hearts] = useState(3);
  const [phase, setPhase] = useState(
    mode === 'link' && isSupabaseConfigured() ? 'joining' : 'p2_pick',
  );
  const [seat, setSeat] = useState(null);
  const [opponentJoined, setOpponentJoined] = useState(false);
  const [p2Pick, setP2Pick] = useState({ hide: null, shot: null });
  const [p1Pick, setP1Pick] = useState({ hide: null, shot: null });
  // Local pick UI
  const [hide, setHide] = useState(null);
  const [shot, setShot] = useState(null);
  const [muted, setMutedState] = useState(isMuted());
  const [toast, setToast] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [lastReveal, setLastReveal] = useState(null);
  const [shake, setShake] = useState(false);
  const flash = (t) => {
    setToast(t);
    setTimeout(() => setToast(''), 2400);
  };

  // Live Supabase realtime: subscribe to match + rounds so opponent moves appear instantly
  useEffect(() => {
    if (!isSupabaseConfigured() || mode !== 'link') return;
    const ch = supabase
      .channel(`match-${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'matches',
          filter: `id=eq.${matchId}`,
        },
        (payload) => {
          const m = payload.new;
          if (!m) return;
          setP1Hearts(3 - (m.p1_hits ?? 0));
          setP2Hearts(3 - (m.p2_hits ?? 0));
          setRound(m.current_round ?? 1);
          if (m.status && m.status !== 'waiting_for_p2') {
            setOpponentJoined(true);
          }
          if (m.status === 'finished')
            setPhase((current) =>
              current === 'reveal' ? current : 'finished',
            );
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rounds',
          filter: `match_id=eq.${matchId}`,
        },
        (payload) => {
          const r = payload.new;
          if (!r) return;
          if (r.resolved_at) {
            setP1Pick({ hide: r.p1_hide, shot: r.p1_shot });
            setP2Pick({ hide: r.p2_hide, shot: r.p2_shot });
            setLastReveal({ p1_hit: r.p1_hit, p2_hit: r.p2_hit });
            setPhase('reveal');
          } else if (
            seat === 'player1' &&
            r.p2_hide !== null &&
            r.p2_hide !== undefined
          ) {
            setRound(r.round_number);
            setP2Pick({ hide: r.p2_hide, shot: r.p2_shot });
            setPhase('p1_pick');
          }
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [matchId, mode, seat]);

  // Try to join as P2 when opening a link (live mode only). If full, server returns error and we redirect home.
  useEffect(() => {
    if (!isSupabaseConfigured() || mode !== 'link') return;
    (async () => {
      try {
        const res = await invokeFunction(supabase, 'join_match', {
          match_id: matchId,
        });
        if (res?.error === 'MATCH_FULL') {
          flash('This match is full. Start your own 1v1.');
          setTimeout(() => nav('/'), 1600);
          return;
        }
        setSeat(res.seat);
        if (
          res.seat === 'player1' &&
          res.status &&
          res.status !== 'waiting_for_p2'
        ) {
          setOpponentJoined(true);
        }
        if (res.status === 'finished') {
          setPhase('finished');
        } else if (res.seat === 'player2') {
          setPhase(res.status === 'p1_to_move' ? 'waiting_p1' : 'p2_pick');
        } else if (res.status === 'p1_to_move') {
          const { data: match, error: matchError } = await supabase
            .from('matches')
            .select('current_round')
            .eq('id', matchId)
            .single();
          if (matchError) throw matchError;
          const { data: move, error: moveError } = await supabase
            .from('rounds')
            .select('round_number,p2_hide,p2_shot')
            .eq('match_id', matchId)
            .eq('round_number', match.current_round)
            .maybeSingle();
          if (moveError) throw moveError;
          if (move) {
            setRound(move.round_number);
            setP2Pick({ hide: move.p2_hide, shot: move.p2_shot });
            setPhase('p1_pick');
          } else {
            setPhase('waiting_p2');
          }
        } else {
          setPhase('waiting_p2');
        }
      } catch (e) {
        if (String(e.message).includes('FULL')) {
          flash('This match is full. Start your own 1v1.');
          setTimeout(() => nav('/'), 1600);
        }
      }
    })();
  }, [matchId, mode, nav]);

  function resetPick() {
    setHide(null);
    setShot(null);
  }

  async function submitP2Pick() {
    if (!hide || !shot) {
      flash('Pick 1 Hide + 1 Shot first');
      return;
    }
    sfx.shoot();
    const pick = { hide, shot };
    setP2Pick(pick);
    resetPick();
    if (mode === 'bot') {
      // Bot is P2 — in bot mode the human is P1, so bot pick was already made secretly at round start.
      // This branch is unused for bot; kept for clarity.
    }
    if (mode === 'link' && isSupabaseConfigured()) {
      try {
        setWaiting(true);
        await invokeFunction(supabase, 'make_move', {
          match_id: matchId,
          round_number: round,
          hide,
          shot,
        });
        setWaiting(false);
        setPhase('waiting_p1');
      } catch (e) {
        setWaiting(false);
        flash(e.message || 'Could not send move');
        return;
      }
    }
    setPhase(mode === 'pass' ? 'pass_to_p1' : 'p1_pick');
  }

  async function submitP1Pick() {
    if (!hide || !shot) {
      flash('Pick 1 Hide + 1 Shot first');
      return;
    }
    sfx.shoot();
    const myPick = { hide, shot };
    setP1Pick(myPick);
    // Resolve reveal: P1 hide vs P2 shot, P2 hide vs P1 shot
    const p1GotHit = myPick.hide === p2Pick.shot;
    const p2GotHit = p2Pick.hide === myPick.shot;
    const nextP1 = p1Hearts - (p1GotHit ? 1 : 0);
    const nextP2 = p2Hearts - (p2GotHit ? 1 : 0);
    if (mode === 'link' && isSupabaseConfigured()) {
      setWaiting(true);
      try {
        const result = await invokeFunction(supabase, 'make_move', {
          match_id: matchId,
          round_number: round,
          hide,
          shot,
        });
        if (result?.resolved) {
          setRound(result.current_round ?? round);
          setP1Hearts(3 - result.p1_hits);
          setP2Hearts(3 - result.p2_hits);
          setLastReveal({
            p1_hit: result.p1_hit,
            p2_hit: result.p2_hit,
            myHide: hide,
            myShot: shot,
            oppHide: p2Pick.hide,
            oppShot: p2Pick.shot,
          });
          if (result.p1_hit) {
            setShake(true);
            sfx.splat();
            sfx.heart();
            setTimeout(() => setShake(false), 450);
          } else if (result.p2_hit) {
            sfx.splat();
          } else {
            sfx.dodge();
          }
          setPhase('reveal');
        }
      } catch (e) {
        flash(e.message || 'Move failed');
        return;
      } finally {
        setWaiting(false);
      }
      return;
    }
    setLastReveal({
      p1_hit: p1GotHit,
      p2_hit: p2GotHit,
      myHide: myPick.hide,
      myShot: myPick.shot,
      oppHide: p2Pick.hide,
      oppShot: p2Pick.shot,
    });
    setP1Hearts(nextP1);
    setP2Hearts(nextP2);
    if (p1GotHit) {
      setShake(true);
      sfx.splat();
      sfx.heart();
      setTimeout(() => setShake(false), 450);
    } else if (p2GotHit) {
      sfx.splat();
    } else {
      sfx.dodge();
    }
    setPhase('reveal');
    if (nextP1 <= 0 || nextP2 <= 0) {
      setTimeout(() => {
        if (nextP1 <= 0 && nextP2 <= 0) {
          /* tie: both lose, P1 wins on tie-break in this build */
        }
      }, 100);
    }
  }

  // Bot: pick secretly at start of each round when phase is p2_pick and mode=bot
  useEffect(() => {
    if (mode !== 'bot' || phase !== 'p2_pick') return;
    const botPick = {
      hide: 1 + Math.floor(Math.random() * 3),
      shot: 1 + Math.floor(Math.random() * 3),
    };
    setP2Pick(botPick);
    // In bot mode, human is P1 and picks immediately — skip visible P2 step
    setPhase('p1_pick');
  }, [mode, phase, round]);

  // Pass mode: after reveal, show recap then next round starts with P2 again
  function nextAfterReveal() {
    if (p1Hearts <= 0 || p2Hearts <= 0) {
      setPhase('finished');
      if (p2Hearts <= 0) sfx.win();
      else sfx.lose();
      return;
    }
    if (mode === 'link') {
      setPhase(seat === 'player2' ? 'p2_pick' : 'waiting_p2');
      return;
    }
    setPhase('recap');
  }
  function nextRound() {
    setRound((r) => r + 1);
    resetPick();
    setP1Pick({ hide: null, shot: null });
    setP2Pick({ hide: null, shot: null });
    setLastReveal(null);
    if (mode === 'bot') setPhase('p2_pick');
    else setPhase('p2_pick');
  }

  const isP2Turn = phase === 'p2_pick';
  const isP1Turn = phase === 'p1_pick';
  const isPlayer2 = mode === 'link' && seat === 'player2';
  const currentLabel =
    phase === 'p2_pick'
      ? mode === 'bot'
        ? 'Bot picking'
        : isPlayer2
          ? 'Your turn'
          : 'Player 2 picking'
      : phase === 'p1_pick'
        ? mode === 'bot' || (mode === 'link' && seat === 'player1')
          ? 'Your turn'
          : 'Player 1 picking'
        : phase === 'pass_to_p1'
          ? 'Pass to Player 1'
          : phase === 'waiting_p1'
            ? 'Waiting for Player 1…'
            : phase === 'waiting_p2'
              ? opponentJoined
                ? 'Player 2 joined'
                : 'Waiting for Player 2…'
              : phase === 'joining'
                ? 'Joining match…'
                : phase === 'reveal'
                  ? 'Reveal!'
                  : phase === 'recap'
                    ? 'Recap'
                    : 'Finished';
  const won = p2Hearts <= 0; // In bot mode, human is P1, so if P2 hearts 0, human wins. In pass mode, P1 is the second picker — winner label handled below
  const leftHearts = mode === 'bot' ? p2Hearts : p1Hearts;
  const leftLabel =
    mode === 'bot' ? 'BOT' : mode === 'link' && seat === 'player1' ? 'YOU' : 'P1';
  const leftIsYou = mode === 'link' && seat === 'player1';
  const leftIsActive = mode === 'bot' ? isP2Turn : isP1Turn;
  const leftJustLost = mode !== 'bot' && seat !== 'player2' && shake;
  const rightHearts = mode === 'bot' ? p1Hearts : p2Hearts;
  const rightLabel = mode === 'bot' || isPlayer2 ? 'YOU' : 'P2';
  const rightIsYou = mode === 'bot' || isPlayer2;
  const rightIsActive = mode === 'bot' ? isP1Turn : isP2Turn;
  const rightJustLost = mode === 'bot' || isPlayer2 ? shake : false;
  const revealForPlayer2 = mode === 'link' && seat === 'player2';
  const localWon =
    mode === 'bot'
      ? won
      : mode === 'link'
        ? revealForPlayer2
          ? p1Hearts <= 0 && p2Hearts > 0
          : p2Hearts <= 0
        : p1Hearts > 0;
  const localHearts = revealForPlayer2 ? p2Hearts : p1Hearts;
  const opponentHearts = revealForPlayer2 ? p1Hearts : p2Hearts;
  const winnerText =
    mode === 'bot'
      ? won
        ? 'You Win!'
        : 'Bot Wins'
      : p1Hearts <= 0 && p2Hearts <= 0
        ? 'Draw!'
        : p1Hearts <= 0
          ? 'Player 2 Wins!'
          : 'Player 1 Wins!';

  return (
    <div
      className={`relative min-h-[100dvh] overflow-hidden bg-gradient-to-b from-[#BFE6F5] via-[#D6F0FF] to-[#78A843] ${shake ? 'animate-shake' : ''}`}
    >
      <div className="relative mx-auto flex min-h-[100dvh] max-w-[460px] flex-col px-3 pb-3">
        <div className="relative flex h-7 items-center justify-center">
          <div
            className="h-1 w-11 rounded-full bg-[#315C69]/55"
            aria-hidden="true"
          />
          <button
            onClick={() => nav('/')}
            aria-label="Back to home"
            className="absolute left-0 rounded-full bg-white/70 px-3 py-1 text-[12px] font-bold text-[#173843]"
          >
            Home
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 py-2">
          <Hearts
            hearts={leftHearts}
            label={leftLabel}
            isYou={leftIsYou}
            isActive={leftIsActive}
            justLost={leftJustLost}
          />
          <div className="min-w-0 text-center">
            <div className="font-display text-[16px] font-extrabold text-[#173843]">
              ROUND {round}
            </div>
            <div className="max-w-[126px] text-[10px] font-extrabold uppercase tracking-wide text-[#244C58]">
              {mode === 'link'
                ? 'FRIEND MATCH • '
                : mode === 'pass'
                  ? 'PASS & PLAY • '
                  : 'VS BOT • '}
              {currentLabel}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const v = !muted;
                setMutedState(v);
                setMuted(v);
              }}
              aria-label={muted ? 'Turn sound on' : 'Mute sound'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/65 text-[16px] text-[#173843]"
            >
              {muted ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
            </button>
            <Hearts
              hearts={rightHearts}
              label={rightLabel}
              isYou={rightIsYou}
              isActive={rightIsActive}
              justLost={rightJustLost}
            />
          </div>
        </div>

        <div className="relative mt-2 flex-1">
          <Arena
            hide={hide}
            shot={shot}
            onHide={(v) => {
              setHide(v);
              sfx.select();
            }}
            onShot={(v) => {
              setShot(v);
              sfx.select();
            }}
            interactive={isP2Turn || isP1Turn}
          />

          {(phase === 'joining' ||
            phase === 'waiting_p1' ||
            phase === 'waiting_p2' ||
            phase === 'pass_to_p1' ||
            phase === 'reveal' ||
            phase === 'recap' ||
            phase === 'finished') && (
            <div className="absolute inset-0 z-20 flex items-center justify-center rounded-[28px] bg-[#102C36]/55 p-4 backdrop-blur-[2px]">
              {(phase === 'joining' ||
                phase === 'waiting_p1' ||
                phase === 'waiting_p2') && (
                <div
                  role="status"
                  aria-live="polite"
                  className="w-full max-w-[340px] rounded-[22px] bg-[#10252D]/95 p-5 text-center text-white shadow-2xl"
                >
                  <h2 className="font-display text-[18px] font-extrabold tracking-wide">
                    {phase === 'joining'
                      ? 'CONNECTING TO MATCH…'
                      : phase === 'waiting_p2'
                        ? opponentJoined
                          ? 'PLAYER 2 JOINED'
                          : 'WAITING FOR PLAYER 2…'
                        : 'WAITING FOR PLAYER 1…'}
                  </h2>
                  <p className="mt-1 text-[13px] font-semibold text-[#E1F2F7]">
                    {phase === 'joining'
                      ? 'Loading the match.'
                      : phase === 'waiting_p2'
                        ? opponentJoined
                          ? 'Player 2 is choosing where to hide and shoot.'
                          : 'Share the link so Player 2 can make the first move.'
                        : 'Your opponent is choosing where to hide and shoot.'}
                  </p>
                  {phase !== 'joining' && (
                    <div className="mt-4 flex gap-2">
                      <a
                        href={whatsappShareUrl(matchId, round)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 rounded-xl bg-[#128C4A] px-3 py-3 text-[13px] font-extrabold text-white"
                      >
                        Share Invite
                      </a>
                      <button
                        onClick={async () => {
                          const ok = await copyText(matchUrl(matchId, round));
                          flash(ok ? 'Link copied!' : 'Copy failed');
                        }}
                        className="rounded-xl bg-white px-3 py-3 text-[13px] font-extrabold text-[#173843]"
                      >
                        Copy Link
                      </button>
                    </div>
                  )}
                </div>
              )}

              {phase === 'pass_to_p1' && (
                <div className="w-full max-w-[340px] rounded-[22px] bg-[#10252D]/95 p-5 text-center text-white shadow-2xl">
                  <h2 className="font-display text-[22px] font-extrabold">
                    Pass to Player 1
                  </h2>
                  <p className="mt-1 text-[13px] font-semibold text-[#E1F2F7]">
                    Player 2, look away. Player 1’s choices stay hidden until
                    reveal.
                  </p>
                  <button
                    onClick={() => {
                      resetPick();
                      setPhase('p1_pick');
                    }}
                    className="mt-4 min-h-[52px] w-full rounded-xl bg-accent px-4 font-display text-[17px] font-extrabold text-[#1A1A1A]"
                  >
                    Player 1 is ready <ArrowRight size={17} className="ml-1 inline" aria-hidden="true" />
                  </button>
                </div>
              )}

              {phase === 'reveal' && lastReveal && (
                <Reveal
                  round={round}
                  myHide={revealForPlayer2 ? p2Pick.hide : p1Pick.hide}
                  myShot={revealForPlayer2 ? p2Pick.shot : p1Pick.shot}
                  oppHide={revealForPlayer2 ? p1Pick.hide : p2Pick.hide}
                  oppShot={revealForPlayer2 ? p1Pick.shot : p2Pick.shot}
                  iGotHit={
                    revealForPlayer2 ? lastReveal.p2_hit : lastReveal.p1_hit
                  }
                  iHitOpp={
                    revealForPlayer2 ? lastReveal.p1_hit : lastReveal.p2_hit
                  }
                  onNext={nextAfterReveal}
                  isFinished={p1Hearts <= 0 || p2Hearts <= 0}
                />
              )}

              {phase === 'recap' && lastReveal && (
                <Recap
                  text={`${lastReveal.p2_hit ? 'You hit them! ' : 'You missed. '}${lastReveal.p1_hit ? 'You got hit. ' : 'You dodged! '} Score — You: ${p1Hearts} • Opp: ${p2Hearts}`}
                  onContinue={nextRound}
                />
              )}

              {phase === 'finished' && (
                <div className="w-full">
                  <Winner
                    won={localWon}
                    onPlayAgain={() => {
                      const id = crypto.randomUUID();
                      nav(`/m/${id}?mode=${mode}`);
                      window.location.reload();
                    }}
                    onHome={() => nav('/')}
                  />
                  <p className="mt-2 text-center text-[13px] font-bold text-white">
                    {winnerText} • Final — You {localHearts} : {opponentHearts}{' '}
                    Opp
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {(isP2Turn || isP1Turn) && (
          <button
            onClick={isP2Turn ? submitP2Pick : submitP1Pick}
            disabled={!hide || !shot || waiting}
            className="mt-3 min-h-[56px] w-full rounded-2xl bg-[#173843] font-display text-[18px] font-extrabold text-white shadow-lg active:scale-[0.98] disabled:bg-[#DCE5E8] disabled:text-[#173843] disabled:shadow-none disabled:cursor-not-allowed"
          >
            {waiting
              ? 'Sending your move…'
              : isP2Turn
                ? <>Lock In <ArrowRight size={17} className="mx-1 inline" aria-hidden="true" /> Pass to Player 1</>
                : 'Lock In & Reveal'}
          </button>
        )}

        <p className="mt-2 text-center text-[11px] font-bold tracking-wide text-[#174354]">
          {mode === 'link'
            ? `Match ${matchId.slice(0, 8)} • ${seat ? `Player ${seat === 'player1' ? '1' : '2'}` : 'Joining…'}`
            : mode === 'pass'
              ? 'PASS & PLAY'
              : 'PAINTBALL • VS BOT'}
        </p>
        {toast && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#1A1A1A] text-white px-4 py-2 rounded-full text-[13px] font-bold shadow z-50">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
