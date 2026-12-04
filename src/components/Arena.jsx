import React from 'react';
import { Shield, Target } from 'lucide-react';
import TireStack from './TireStack.jsx';

export default function Arena({
  hide,
  shot,
  onHide,
  onShot,
  lockedHide,
  lockedShot,
  reveal,
  lastReveal,
  interactive = true,
}) {
  return (
    <div className="relative isolate min-h-[500px] overflow-hidden rounded-[28px] border border-white/60 bg-[#78A843] shadow-game">
      <img
        src="/arena.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-90"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#BFE6F5]/65 via-[#BFE6F5]/5 to-[#477329]/35 pointer-events-none" />
      <div className="relative flex min-h-[500px] flex-col justify-between p-3 sm:p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F7FF]/95 px-3 py-1 text-[12px] font-black tracking-wide text-[#173843]">
            <Shield size={14} aria-hidden="true" />
            HIDE BEHIND A STACK
          </span>
          <span className="rounded-full bg-[#173843] px-2.5 py-1 text-[11px] font-bold text-white">
            PICK 1
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {[1, 2, 3].map((i) => (
            <TireStack
              key={i}
              index={i}
              variant="hide"
              selected={hide === i}
              disabled={!interactive || !!lockedHide}
              hit={
                reveal && lastReveal && lastReveal.p1_hit && i === lockedHide
              }
              onClick={() => interactive && onHide(i)}
            />
          ))}
        </div>

        <div className="my-3 flex items-center gap-2">
          <div className="h-[2px] flex-1 rounded bg-white/70" />
          <span className="rounded-full bg-[#173843]/90 px-3 py-1 text-[11px] font-black tracking-wide text-white">
            AIM AT ONE STACK ↓
          </span>
          <div className="h-[2px] flex-1 rounded bg-white/70" />
        </div>

        <div className="flex items-center justify-between mb-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[12px] font-black tracking-wide text-[#1A1A1A]">
            <Target size={14} aria-hidden="true" />
            CHOOSE A SHOT TARGET
          </span>
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#1A1A1A]">
            PICK 1
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {[1, 2, 3].map((i) => (
            <TireStack
              key={i}
              index={i}
              variant="shoot"
              selected={shot === i}
              disabled={!interactive || !!lockedShot}
              hit={
                reveal && lastReveal && lastReveal.p2_hit && i === lockedShot
              }
              onClick={() => interactive && onShot(i)}
            />
          ))}
        </div>

        <div className="mt-3 flex items-end justify-between">
          <div className="max-w-[62%] rounded-2xl bg-[#173843]/90 px-3 py-2 text-[12px] font-bold leading-tight text-white shadow">
            <span className="font-black">Aim and move.</span>
            <br />
            Hide behind one stack; shoot at one.
          </div>
          <img
            src="/soldier.png"
            alt=""
            className="w-[76px] h-[76px] object-cover rounded-xl drop-shadow-lg"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
      </div>
    </div>
  );
}
