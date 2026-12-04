// Tiny Web Audio sounds — no assets needed. Respects mute.
let ctx = null
let muted = typeof localStorage !== 'undefined' && localStorage.getItem('paintball_muted') === '1'

export function isMuted() { return muted }
export function setMuted(v) { muted = v; try { localStorage.setItem('paintball_muted', v ? '1' : '0') } catch {} }

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
  if (muted) return
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
    const o = ctx.createOscillator(); const g = ctx.createGain()
    o.type = type; o.frequency.value = freq
    g.gain.setValueAtTime(vol, ctx.currentTime + when)
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur)
    o.connect(g); g.connect(ctx.destination)
    o.start(ctx.currentTime + when); o.stop(ctx.currentTime + when + dur)
  } catch {}
}
export const sfx = {
  select: () => tone(620, 0.08, 'sine', 0.08),
  shoot: () => { tone(180, 0.12, 'square', 0.12); tone(90, 0.1, 'sine', 0.1, 0.02) },
  splat: () => { tone(320, 0.15, 'sawtooth', 0.1); tone(140, 0.2, 'sine', 0.12, 0.05) },
  dodge: () => tone(500, 0.12, 'sine', 0.08),
  heart: () => tone(240, 0.2, 'triangle', 0.12),
  win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.12)) },
  lose: () => tone(120, 0.4, 'sawtooth', 0.1),
}
