// Vercel OG route: set SUPABASE_SERVICE_ROLE_KEY in Vercel Dashboard (Vercel allows SUPABASE_ prefix).
// Do NOT set it via `supabase secrets set` — Supabase reserves SUPABASE_ prefix and auto-injects it in Edge Functions.
// Fallback to SERVICE_ROLE_KEY if you renamed it.
// Vercel Edge / Serverless — Dynamic OG tags for /m/[match_id]
// Fetches match from Supabase (service_role, server-only) and returns HTML with meta BEFORE React loads.
// Env (Vercel): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VITE_PUBLIC_URL (or VERCEL_URL)

export const config = { runtime: 'edge' }

export default async function handler(req) {
  const url = new URL(req.url)
  const matchId = url.pathname.split('/m/')[1]?.split('/')[0] || ''
  const base = process.env.VITE_PUBLIC_URL || `https://${req.headers.get('host')}`

  let round = 1, status = 'waiting_for_p2'
  try {
    const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/matches?id=eq.${matchId}&select=current_round,status`, {
      headers: { apikey: (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SERVICE_ROLE_KEY), Authorization: `Bearer ${(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SERVICE_ROLE_KEY)}` },
    })
    const rows = await res.json()
    if (rows?.[0]) { round = rows[0].current_round || 1; status = rows[0].status }
  } catch {}

  const title = `Paintball - Round ${round} | Your Turn`
  const desc = status === 'finished' ? 'Match finished — see who won!' : `Player to move - Round ${round} - Can you dodge?`
  const html = `<!doctype html><html><head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <meta property="og:title" content="🎨🔫 Paintball - Round ${round} - Your Turn!" />
    <meta property="og:description" content="${desc}" />
    <meta property="og:image" content="${base}/og-paintball.png" />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta http-equiv="refresh" content="0; url=/?m=${matchId}" />
  </head><body><p>Loading Paintball… <a href="/">Play</a></p><script>window.location.href='/?m=${matchId}'</script></body></html>`
  return new Response(html, { headers: { 'Content-Type': 'text/html' } })
}
