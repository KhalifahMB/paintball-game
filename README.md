# 🎨🔫 Paintball — 1v1 in WhatsApp

**No download, no sign-up. Hide, shoot, dodge. First to lose 3 hearts loses.**

Mobile-first game built for WhatsApp In-App Browser. React + Vite + Tailwind CSS + Supabase (Edge Functions + Postgres + Realtime).

> **Live preview:** Open the artifact preview in this chat to play instantly (Bot + Pass & Play work without Supabase).
> **This repo:** Full source with real Supabase integration for cross-phone 1v1 via WhatsApp link.

---

## ✨ Features

- **1v1, 3 hits to lose** — Player 2 picks first (Hide + Shot, hidden), then Player 1 picks, instant reveal
- **3 modes**
  - 🤖 **Quick Match vs Bot** — instant, bot picks hidden
  - 👥 **2 Players on this phone** — Pass & Play with “look away” screens
  - 💬 **Friend Link / WhatsApp** — create match → share link → first tapper becomes Player 2 permanently
- **Token auth, no accounts** — `player_token = crypto.randomUUID()` in `localStorage` + cookie (30 days, `SameSite=Lax`)
- **Server-authoritative** — Edge Functions verify token, turn, and round not resolved. Client never trusted.
- **No spectator mode** — if both seats filled and token matches neither, redirect home with “This match is full. Start your own 1v1.”
- **WhatsApp-native** — UA detection, `wa.me/?text=...` share, 100dvh, no scroll, min 56px targets
- **Dynamic OG tags** — Vercel Edge route `/m/[match_id]` returns `og:title`, `og:description`, `og:image` before React loads
- **Juice** — Framer Motion-ready CSS + Web Audio: tire bounce, gun recoil, splat burst, screen shake, heart pop, confetti, shoot/splat/win/lose sounds + mute toggle
- **Premium arena** — sky `#BFE6F5`, grass `#7CB342`, tires `#1A1A1A`, accent `#FFC107`, paint pink/blue/green, Baloo 2 + Nunito

## 🗂️ Project structure

```
paintball-1v1/
├── .env.example            # ← copy to .env, fill YOUR keys (never commit .env)
├── index.html              # Static meta + OG + fonts
├── vite.config.js
├── tailwind.config.js
├── vercel.json             # /m/:id → OG route, SPA fallback
├── public/
│   ├── arena.jpg           # Arena background
│   ├── soldier.png         # Soldier character
│   └── og-paintball.png    # 1200×630 OG image
├── src/
│   ├── main.jsx
│   ├── App.jsx             # Routes: / and /m/:matchId
│   ├── index.css
│   ├── lib/
│   │   ├── supabase.js     # createClient (anon key only)
│   │   ├── auth.js         # getOrCreateToken + invokeFunction (x-player-token)
│   │   ├── sounds.js       # Web Audio SFX + mute
│   │   └── whatsapp.js     # isWhatsAppBrowser, matchUrl, wa.me share, copy
│   ├── components/
│   │   ├── Arena.jsx       # Top Hide row + Bottom Shoot row + soldier
│   │   ├── TireStack.jsx
│   │   ├── Hearts.jsx
│   │   ├── Reveal.jsx
│   │   ├── Recap.jsx
│   │   └── Winner.jsx
│   └── pages/
│       ├── Home.jsx        # Start Match, Join, My Matches
│       └── Game.jsx        # Full state machine + realtime subscription
├── supabase/
│   ├── migrations/20261205_create_matches_rounds.sql
│   ├── migrations/20261205000600_enable_match_realtime.sql
│   ├── config.toml
│   └── functions/
│       ├── create_match/index.ts
│       ├── join_match/index.ts
│       ├── make_move/index.ts
│       └── _shared/cors.ts
└── api/
    └── m/[match_id].js     # Vercel Edge — dynamic OG tags
```

## 🚀 Quick start (preview, no Supabase)

```bash
npm install
npm run dev
# → http://localhost:5173
```

Bot + Pass & Play work immediately. Link mode falls back to local matches until Supabase is configured.

## 🔑 Full setup (cross-phone 1v1)

### 1. Supabase project

1. Create project at https://supabase.com/dashboard
2. **SQL Editor → New query** → paste `supabase/migrations/20261205_create_matches_rounds.sql` → Run
   - Creates `matches` + `rounds`, indexes, RLS (deny direct writes), `touch_updated_at` trigger
3. Run `supabase/migrations/20261205000600_enable_match_realtime.sql` in the SQL Editor to enable live updates for both tables. Existing projects need this migration once too.

### 2. Environment

```bash
cp .env.example .env
# Fill in:
# VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
# VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
# VITE_PUBLIC_URL=http://localhost:5173  (later: https://your-domain.vercel.app)
```

Get keys: **Supabase Dashboard → Project Settings → API**

- Project URL → `VITE_SUPABASE_URL` / `SUPABASE_URL`
- `anon public` → `VITE_SUPABASE_ANON_KEY`
- `service_role` (secret) → **never** in `VITE_*`, never in frontend. Only in Supabase Secrets + Vercel Secrets.

### 3. Edge Functions

```bash
npm i -g supabase
supabase login
supabase link --project-ref YOUR-PROJECT-REF

supabase functions deploy create_match
supabase functions deploy join_match
supabase functions deploy make_move

# Server secret (used ONLY inside Edge Functions)

# DO NOT run `supabase secrets set SUPABASE_...` — Supabase reserves SUPABASE_ prefix.
# SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are AUTO-INJECTED into Edge Functions.
# Just deploy — no secrets command needed for Edge Functions.
# Only set SUPABASE_SERVICE_ROLE_KEY in Vercel Dashboard (for api/m/[match_id].js), not via Supabase CLI.
```

### 4. Deploy (Vercel)

```bash
npm run build
# Vercel Dashboard → Import repo → set env vars:
# VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_PUBLIC_URL=https://your-domain.vercel.app
# SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY  (for api/m/[match_id].js OG route)
```

`vercel.json` already routes `/m/:id` → OG Edge route, everything else → SPA.

## 🎮 How the game works

| Step | Who      | What                                                                                             |
| ---- | -------- | ------------------------------------------------------------------------------------------------ |
| 1    | Player 1 | Start Match → Copy Link / Share to WhatsApp                                                      |
| 2    | Player 2 | First tapper on link becomes Player 2 permanently, match locks to 2 players                      |
| 3    | Player 2 | Picks 1 Hide (top 3) + 1 Shot (bottom 3), taps Send                                              |
| 4    | Player 1 | Does NOT see P2 picks. Picks Hide + Shot, taps Lock In → instant reveal                          |
| 5    | Reveal   | If P1 Hide == P2 Shot → P1 loses 1 ❤️. If P2 Hide == P1 Shot → P2 loses 1 ❤️. Both can hit/miss. |
| 6    | Loop     | Recap (“You hit / missed, You got hit / dodged”) → next round, P2 picks first again              |
| 7    | End      | First to lose 3 hearts loses. Trophy + confetti + Play Again (new match_id)                      |

**Multiple games:** Every Start Match creates a NEW `match_id`. A user can have 3 separate games with 3 friends at once. Never reuse a link.

## 🔐 Auth & security

- Token: `crypto.randomUUID()` on first visit, saved in **both** `localStorage: paintball_token` **and** cookie (30 days, `SameSite=Lax`, `path=/`). On load: localStorage first → cookie → resync.
- Every request sends `x-player-token` header + `player_token` in body.
- Edge Functions verify: (1) token == `player1_token` or `player2_token`, (2) it is that player's turn (P2 first, then P1), (3) round not already resolved.
- RLS denies direct table writes. All writes go through Edge Functions with `service_role`.
- If token matches neither and both seats filled → `MATCH_FULL` → client redirects to Home with “This match is full. Start your own 1v1.” No spectator mode.

### Database schema

**matches:** `id uuid PK`, `player1_token text`, `player2_token text nullable`, `current_round int`, `p1_hits int` (hearts lost), `p2_hits int`, `status text`, `winner_token text nullable`, `created_at`, `updated_at`
Statuses: `waiting_for_p2`, `p2_to_move`, `p1_to_move`, `p1_to_move_next`, `p2_to_move_after_recap`, `finished`

**rounds:** `id`, `match_id FK`, `round_number`, `p1_hide 1-3`, `p1_shot 1-3`, `p2_hide 1-3`, `p2_shot 1-3`, `p1_hit bool` (P1 got hit), `p2_hit bool` (P2 got hit), `resolved_at`
Unique: `(match_id, round_number)`

## 📱 WhatsApp integration

- Detect WhatsApp In-App Browser via `User-Agent` containing `WhatsApp`. If not WhatsApp, show warning banner but allow play if token matches.
- After each turn: **Send to WhatsApp** → `https://wa.me/?text=Your%20turn!%20Paintball%20Round%20X%20-%20https://YOUR-DOMAIN/m/[match_id]` (URL-encoded) + **Copy Link** fallback.
- Game fits `100dvh`, no scroll, no external links except `wa.me`.
- Dynamic OG: `api/m/[match_id].js` fetches match and returns:
  ```html
  <title>Paintball - Round X | Your Turn</title>
  <meta property="og:title" content="🎨🔫 Paintball - Round X - Your Turn!" />
  <meta property="og:description" content="Player 1 to move - Can you dodge?" />
  <meta property="og:image" content="https://YOUR-DOMAIN/og-paintball.png" />
  ```

## 🔊 Sound & animation

- Web Audio (no assets): `shoot pop`, `hit splat`, `win cheer`, `lose thud`. Mute toggle top-right, persisted in `localStorage: paintball_muted`.
- CSS keyframes (<300ms): tire bounce, gun recoil, splat burst, screen shake, heart pop, confetti, slide Pick → Waiting → Reveal → Recap.

## ⚙️ All APIs / env vars used

| Variable                               | Where                               | Public?              | Purpose                                             |
| -------------------------------------- | ----------------------------------- | -------------------- | --------------------------------------------------- |
| `VITE_SUPABASE_URL`                    | Frontend (`supabase.js`)            | Yes                  | Supabase project URL                                |
| `VITE_SUPABASE_ANON_KEY`               | Frontend                            | Yes (RLS-protected)  | Anon key for client reads + function invokes        |
| `VITE_PUBLIC_URL`                      | Frontend (`whatsapp.js`) + OG route | Yes                  | Base URL for share links / OG image                 |
| `VITE_APP_NAME`                        | Frontend (optional)                 | Yes                  | App name in share text                              |
| `SUPABASE_URL`                         | Edge Functions + Vercel OG route    | **No — server only** | Server-side Supabase URL                            |
| `SUPABASE_SERVICE_ROLE_KEY`            | Edge Functions + Vercel OG route    | **No — secret**      | Bypasses RLS, verifies moves. Never in browser.     |
| `SUPABASE_ANON_KEY`                    | Server (optional)                   | No                   | Server-side anon reads if needed                    |
| `VITE_POSTHOG_KEY` / `VITE_SENTRY_DSN` | Optional                            | Yes                  | Only if you add analytics — not included by default |

**No other APIs.** No Firebase, no Pusher, no custom WebSocket server — Realtime is via Supabase Channels (`postgres_changes` on `matches` + `rounds`).

## 🧪 Testing checklist

- [ ] Bot mode: pick Hide+Shot → Lock In → reveal shows correct hit/miss
- [ ] Pass mode: P2 picks → pass screen hides picks → P1 picks → reveal
- [ ] Link mode (live): P1 creates → P2 taps link → becomes P2 → P2 move appears instantly for P1 via Realtime
- [ ] Full match: 3rd heart lost → Winner screen + Play Again creates NEW match_id
- [ ] Third person opening link → “This match is full” + redirect Home
- [ ] Wrong turn: P1 trying to move before P2 → `NOT_YOUR_TURN` (server)
- [ ] Double submit same round → `ALREADY_MOVED` / `ROUND_ALREADY_RESOLVED`
- [ ] Refresh mid-match: token resyncs from cookie, match resumes

## 🛠️ Scripts

```bash
npm run dev      # Vite dev server
npm run build    # Production build
npm run preview  # Preview production build
```

## 📄 License

MIT — free to use, fork, and ship.
