export function isWhatsAppBrowser() {
  if (typeof navigator === 'undefined') return false
  return /WhatsApp/i.test(navigator.userAgent)
}
export function matchUrl(matchId, round = 1) {
  const base = import.meta.env.VITE_PUBLIC_URL || window.location.origin
  return `${base.replace(/\/$/, '')}/m/${matchId}`
}
export function whatsappShareUrl(matchId, round = 1) {
  const text = `Your turn! 🎨🔫 Paintball Round ${round} — Hide, shoot, dodge! ${matchUrl(matchId, round)}`
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true }
  catch {
    try {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); return true
    } catch { return false }
  }
}
