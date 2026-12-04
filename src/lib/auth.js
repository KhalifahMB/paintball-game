// Token-based auth, no accounts.
// Token lives in BOTH localStorage and cookie (30 days, SameSite=Lax, path=/)
// On load: localStorage first, then cookie, resync if one is missing.

const KEY = 'paintball_token'

function readCookie() {
  try {
    const m = document.cookie.match(new RegExp('(?:^|; )' + KEY + '=([^;]*)'))
    return m ? decodeURIComponent(m[1]) : null
  } catch { return null }
}
function writeCookie(token) {
  try {
    const exp = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toUTCString()
    document.cookie = `${KEY}=${encodeURIComponent(token)}; expires=${exp}; path=/; SameSite=Lax`
  } catch {}
}

export function getOrCreateToken() {
  let fromStorage = null
  try { fromStorage = localStorage.getItem(KEY) } catch {}
  const fromCookie = readCookie()
  const token = fromStorage || fromCookie || crypto.randomUUID()
  try { localStorage.setItem(KEY, token) } catch {}
  writeCookie(token)
  return token
}

export function getToken() {
  try { return localStorage.getItem(KEY) || readCookie() } catch { return readCookie() }
}

// Helper to call Edge Functions with the token in header + body (server verifies both)
export async function invokeFunction(supabase, name, body = {}) {
  const token = getOrCreateToken()
  const { data, error } = await supabase.functions.invoke(name, {
    body: { ...body, player_token: token },
    headers: { 'x-player-token': token },
  })
  if (error) throw error
  if (data?.error) throw new Error(data.error)
  return data
}
