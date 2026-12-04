import React from 'react'
import TireStack from './TireStack.jsx'

export default function Arena({ hide, shot, onHide, onShot, lockedHide, lockedShot, reveal, lastReveal }) {
  return (
    <div className="relative overflow-hidden rounded-[28px] border-[3px] border-white shadow-game bg-[#8BC34A]">
      {/* Arena background image */}
      <img src="/arena.jpg" alt="" className="absolute inset-0 w-full h-full object-cover opacity-90" onError={(e)=>{e.currentTarget.style.display='none'}} />
      <div className="absolute inset-0 bg-gradient-to-b from-[#BFE6F5]/70 via-transparent to-[#7CB342]/60 pointer-events-none" />
      <div className="relative p-3 sm:p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="bg-white/95 rounded-full px-3 py-1 text-[12px] font-black tracking-wide">🛡️ WHERE YOU HIDE — TOP</span>
          <span className="bg-[#1A1A1A] text-white rounded-full px-2.5 py-1 text-[11px] font-bold">PICK 1</span>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {[1,2,3].map(i => (
            <TireStack key={i} index={i} variant="hide" selected={hide===i} disabled={!!lockedHide}
              hit={reveal && lastReveal && lastReveal.p1_hit && i===lockedHide}
              onClick={()=>onHide(i)} />
          ))}
        </div>

        <div className="my-3 flex items-center gap-2">
          <div className="h-[2px] flex-1 bg-white/70 rounded" />
          <span className="bg-white px-3 py-1 rounded-full text-[11px] font-black tracking-widest">AIM AND MOVE ↓</span>
          <div className="h-[2px] flex-1 bg-white/70 rounded" />
        </div>

        <div className="flex items-center justify-between mb-2">
          <span className="bg-accent rounded-full px-3 py-1 text-[12px] font-black tracking-wide">🎯 WHERE YOU SHOOT — BOTTOM</span>
          <span className="bg-white rounded-full px-2.5 py-1 text-[11px] font-bold">PICK 1</span>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {[1,2,3].map(i => (
            <TireStack key={i} index={i} variant="shoot" selected={shot===i} disabled={!!lockedShot}
              hit={reveal && lastReveal && lastReveal.p2_hit && i===lockedShot}
              onClick={()=>onShot(i)} />
          ))}
        </div>

        {/* Soldier */}
        <div className="mt-3 flex items-end justify-between">
          <div className="bg-white/95 rounded-2xl px-3 py-2 shadow text-[12px] font-bold leading-tight max-w-[62%]">
            <span className="font-black">Soldier ready.</span><br/>Pick hide + shot, then Lock In.
          </div>
          <img src="/soldier.png" alt="Soldier kneeling with paintball gun" className="w-[92px] h-[92px] object-cover rounded-2xl border-2 border-white shadow animate-float bg-white" onError={(e)=>{e.currentTarget.style.display='none'}} />
        </div>
      </div>
    </div>
  )
}
