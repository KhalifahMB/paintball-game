import React from 'react'

export default function TireStack({ index, selected, hit, miss, disabled, onClick, variant = 'hide' }) {
  const colors = ['#FF2D78', '#2D9CFF', '#2DFF7A']
  const color = colors[index - 1]
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`relative w-full aspect-[4/3.4] rounded-[22px] border-[3px] transition-all active:scale-95 flex flex-col items-center justify-center gap-1 select-none
        ${selected ? 'border-accent bg-white shadow-game scale-[1.04] animate-tire' : 'border-black/10 bg-white/90 shadow hover:scale-[1.02]'}
        ${disabled ? 'opacity-60' : ''}`}
      style={{ minHeight: 96 }}
    >
      <div className="text-[11px] font-black tracking-widest uppercase" style={{ color }}>{variant === 'hide' ? 'Hide' : 'Shoot'} • {index}</div>
      <div className="flex flex-col items-center leading-none -space-y-1.5" aria-hidden>
        <span className="text-[34px]">🛞</span>
        <span className="text-[34px]">🛞</span>
        <span className="text-[34px]">🛞</span>
      </div>
      <div className="text-[12px] font-black text-[#1A1A1A]">Stack {index}</div>
      {selected && <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-accent border-2 border-white flex items-center justify-center text-[14px] shadow">✓</span>}
      {hit && (
        <span className="absolute inset-0 flex items-center justify-center animate-splat">
          <span className="text-[52px] drop-shadow-lg" style={{ color }}>💥</span>
          <span className="absolute text-[26px]">🎨</span>
        </span>
      )}
      {miss && <span className="absolute top-2 right-2 bg-black/70 text-white text-[11px] font-bold px-2 py-0.5 rounded-full">MISS</span>}
    </button>
  )
}
