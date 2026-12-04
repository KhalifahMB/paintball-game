import React from 'react'

export default function Hearts({ hearts = 3, label, isYou = false, justLost = false }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-lg font-black text-white shadow ${isYou ? 'bg-paintBlue' : 'bg-[#1A1A1A]'}`}>
        {label}
      </div>
      <div className="flex gap-0.5">
        {[1,2,3].map(i => (
          <span key={i} className={`text-[20px] leading-none ${i <= hearts ? 'opacity-100' : 'opacity-20 grayscale'} ${justLost && i === hearts+1 ? 'animate-heart inline-block' : ''}`}>
            ❤️
          </span>
        ))}
      </div>
    </div>
  )
}
