import React from 'react';
import { Heart, UserRound } from 'lucide-react';

export default function Hearts({
  hearts = 3,
  label,
  isYou = false,
  isActive = false,
  justLost = false,
}) {
  return (
    <div
      className="flex flex-col items-center gap-1"
      role="group"
      aria-label={`${label}: ${hearts} of 3 hearts${isActive ? ', choosing now' : ''}`}
    >
      <span className="text-[11px] font-extrabold tracking-wide text-[#174354]">
        {label}
      </span>
      <div
        className={`relative w-12 h-12 rounded-full border-2 flex items-center justify-center shadow-md ${isYou ? 'bg-[#5B2C83]' : 'bg-[#155E4B]'} ${isActive ? 'border-accent ring-2 ring-accent/70' : 'border-white/80'}`}
      >
        <UserRound
          size={30}
          strokeWidth={2.5}
          className="text-white"
          aria-hidden="true"
        />
      </div>
      <div className="flex gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <Heart
            key={i}
            size={16}
            strokeWidth={2.5}
            fill={i <= hearts ? '#E11D48' : '#CBD5E1'}
            className={`${i <= hearts ? 'text-rose-700' : 'text-slate-400'} ${justLost && i === hearts + 1 ? 'animate-heart' : ''}`}
          />
        ))}
      </div>
    </div>
  );
}
