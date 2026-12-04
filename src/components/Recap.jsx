import React from 'react';
import { ArrowRight, ClipboardList } from 'lucide-react';
export default function Recap({ text, onContinue }) {
  return (
    <div className="bg-white rounded-[28px] p-5 shadow-game text-center">
      <div className="flex justify-center text-[#173843]"><ClipboardList size={32} aria-hidden="true" /></div>
      <h3 className="font-display text-[22px] font-extrabold">Quick Recap</h3>
      <p className="text-[15px] font-semibold text-[#27323D] mt-1">{text}</p>
      <button
        onClick={onContinue}
        className="mt-4 w-full min-h-[56px] rounded-2xl bg-accent font-display font-extrabold text-[18px] shadow active:scale-[0.98]"
      >
        Continue <ArrowRight size={18} className="ml-1 inline" aria-hidden="true" />
      </button>
    </div>
  );
}
