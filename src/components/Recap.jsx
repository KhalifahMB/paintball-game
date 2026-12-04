import React from 'react';
export default function Recap({ text, onContinue }) {
  return (
    <div className="bg-white rounded-[28px] p-5 shadow-game text-center">
      <div className="text-[34px]">📋</div>
      <h3 className="font-display text-[22px] font-extrabold">Quick Recap</h3>
      <p className="text-[15px] font-semibold text-[#27323D] mt-1">{text}</p>
      <button
        onClick={onContinue}
        className="mt-4 w-full min-h-[56px] rounded-2xl bg-accent font-display font-extrabold text-[18px] shadow active:scale-[0.98]"
      >
        Continue →
      </button>
    </div>
  );
}
