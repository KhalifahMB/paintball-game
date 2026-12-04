import React from 'react'
import { HeartCrack, House, RotateCcw, Trophy } from 'lucide-react'
const PIECES = ['#FF2D78','#2D9CFF','#2DFF7A','#FFC107','#fff','#7CB342']
export default function Winner({ won, onPlayAgain, onHome }) {
  const ResultIcon = won ? Trophy : HeartCrack
  return (
    <div className="relative overflow-hidden bg-white rounded-[28px] p-6 shadow-game text-center">
      {Array.from({length: 28}).map((_,i)=>(
        <span key={i} className="confetti-piece" style={{ left: `${(i*37)%100}%`, width: 8, height: 14, background: PIECES[i%PIECES.length], animationDuration: `${2.2 + (i%5)*0.4}s`, animationDelay: `${(i%7)*0.2}s` }} />
      ))}
      <div className="flex justify-center text-[#173843]"><ResultIcon size={56} strokeWidth={2.2} aria-hidden="true" /></div>
      <h2 className="font-display text-[32px] font-extrabold leading-tight mt-2">{won ? 'You Win!' : 'You Lost'}</h2>
      <p className="font-semibold text-[#334155] mt-1">{won ? 'Champion of the arena. 3 hits landed, 0 mercy.' : 'They got you 3 times. Rematch?'}</p>
      <button onClick={onPlayAgain} className="mt-5 inline-flex w-full min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-accent font-display font-extrabold text-[18px] shadow active:scale-[0.98]"><RotateCcw size={18} aria-hidden="true" /> Play Again — New Match</button>
      <button onClick={onHome} className="mt-2 inline-flex w-full min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-black/5 font-bold"><House size={17} aria-hidden="true" /> Back to Home</button>
    </div>
  )
}
