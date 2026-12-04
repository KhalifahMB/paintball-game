import React from 'react';
import { ArrowRight, Disc3, Sparkles, Target, Wind } from 'lucide-react';

export default function Reveal({
  round,
  myHide,
  myShot,
  oppHide,
  oppShot,
  iGotHit,
  iHitOpp,
  onNext,
  isFinished,
}) {
  const OutcomeIcon =
    iHitOpp && iGotHit ? Sparkles : iHitOpp || iGotHit ? Target : Wind;
  const outcomeTitle = iHitOpp && iGotHit
    ? 'Double Hit!'
    : iHitOpp
      ? 'You Hit Them!'
      : iGotHit
        ? 'You Got Hit!'
        : 'Both Dodged!';

  return (
    <div className="bg-white rounded-[28px] p-5 shadow-game border-[3px] border-accent text-center">
      <div className="text-[12px] font-black tracking-[0.2em] text-[#334155]">
        ROUND {round} — REVEAL
      </div>
      <h2 className="mt-1 flex items-center justify-center gap-2 font-display text-[28px] font-extrabold leading-tight">
        <OutcomeIcon size={25} aria-hidden="true" />
        {outcomeTitle}
      </h2>

      <div className="grid grid-cols-2 gap-3 mt-4 text-left">
        <div className="rounded-2xl bg-[#FFF8E1] p-3 border-2 border-accent/40">
          <div className="text-[11px] font-black tracking-widest">
            YOU HID BEHIND
          </div>
          <div className="flex items-center gap-2 whitespace-nowrap text-[22px]">
            <Disc3 size={22} aria-hidden="true" /> <b>Stack {myHide}</b>
          </div>
          <div className="text-[12px] font-bold">
            {iGotHit ? 'Their shot hit you' : 'Their shot missed you'}
          </div>
        </div>
        <div className="rounded-2xl bg-[#E3F2FD] p-3 border-2 border-paintBlue/30">
          <div className="text-[11px] font-black tracking-widest">
            YOU SHOT AT
          </div>
          <div className="flex items-center gap-2 whitespace-nowrap text-[22px]">
            <Target size={22} aria-hidden="true" /> <b>Stack {myShot}</b>
          </div>
          <div className="text-[12px] font-bold">
            {iHitOpp ? 'You hit them' : 'They dodged'}
          </div>
        </div>
      </div>
      <p className="text-[13px] text-[#334155] font-semibold mt-3">
        Opponent hid behind Stack {oppHide} and shot at Stack {oppShot}.
      </p>
      <button
        onClick={onNext}
        className="mt-4 w-full min-h-[56px] rounded-2xl bg-[#1A1A1A] text-white font-display font-extrabold text-[18px] shadow active:scale-[0.98]"
      >
        {isFinished ? 'See Winner' : 'Next Round'}
        <ArrowRight size={18} className="ml-1 inline" aria-hidden="true" />
      </button>
    </div>
  );
}
