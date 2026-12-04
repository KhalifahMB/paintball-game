import React from 'react';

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
        <svg viewBox="0 0 24 24" className="w-8 h-8" aria-hidden="true">
          <circle cx="12" cy="8" r="4" fill="white" />
          <path
            d="M4.5 21c.7-4.1 3.2-6.2 7.5-6.2s6.8 2.1 7.5 6.2"
            fill="white"
          />
        </svg>
      </div>
      <div className="flex gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={`text-[15px] leading-none ${i <= hearts ? 'opacity-100' : 'opacity-40 grayscale'} ${justLost && i === hearts + 1 ? 'animate-heart inline-block' : ''}`}
          >
            ❤️
          </span>
        ))}
      </div>
    </div>
  );
}
