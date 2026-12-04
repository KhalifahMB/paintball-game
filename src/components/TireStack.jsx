import React from 'react';
import { Check, Paintbrush, Sparkles } from 'lucide-react';

export default function TireStack({
  index,
  selected,
  hit,
  miss,
  disabled,
  onClick,
  variant = 'hide',
}) {
  const colors = ['#FF2D78', '#2D9CFF', '#2DFF7A'];
  const color = colors[index - 1];
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={`${variant === 'hide' ? 'Hide behind' : 'Shoot at'} Stack ${index}`}
      className={`relative flex w-full flex-col items-center justify-center gap-1 rounded-[28px] border-2 transition-all active:scale-95 select-none
        ${selected ? 'border-accent bg-white/45 shadow-lg scale-[1.03] animate-tire' : 'border-transparent bg-[#173843]/5 hover:bg-white/20'}
        ${disabled ? 'opacity-60' : ''}`}
      style={{ minHeight: variant === 'hide' ? 116 : 160 }}
    >
      <div
        className={`flex flex-col items-center leading-none ${variant === 'hide' ? '-space-y-2' : '-space-y-3'}`}
        aria-hidden
      >
        <span className={variant === 'hide' ? 'text-[32px]' : 'text-[48px]'}>
          🛞
        </span>
        <span className={variant === 'hide' ? 'text-[32px]' : 'text-[48px]'}>
          🛞
        </span>
        <span className={variant === 'hide' ? 'text-[32px]' : 'text-[48px]'}>
          🛞
        </span>
      </div>
      <div className="rounded-full bg-[#173843]/90 px-2.5 py-0.5 text-[11px] font-black text-white">
        STACK {index}
      </div>
      {selected && (
        <span className="absolute right-0 top-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-accent text-[#1A1A1A] shadow">
          <Check size={16} strokeWidth={3} aria-hidden="true" />
        </span>
      )}
      {hit && (
        <span className="absolute inset-0 flex items-center justify-center animate-splat" aria-hidden="true">
          <Sparkles size={52} className="drop-shadow-lg" style={{ color }} />
          <Paintbrush size={25} className="absolute" style={{ color }} />
        </span>
      )}
      {miss && (
        <span className="absolute top-2 right-2 bg-black/70 text-white text-[11px] font-bold px-2 py-0.5 rounded-full">
          MISS
        </span>
      )}
    </button>
  );
}
