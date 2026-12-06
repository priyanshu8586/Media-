# MediaVault

Paste a YouTube, Instagram, Facebook or Pinterest link. MediaVault asks the platform's **official API** what is available and shows the title, creator, duration, thumbnail and any files the platform permits you to save. Where a platform offers no authorized download route, you get the details and a link to the original. There are no decoy buttons and no fake results.

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · Framer Motion · Lucide · Next.js API routes (Node runtime) · Supabase (Auth + Postgres + RLS)

---

## What works, and what does not

This is the part to read before promising anything to users.

| Platform | Metadata source | Downloads | Needs |
|---|---|---|---|
| YouTube | YouTube Data API v3 `videos.list` | **None.** YouTube has no authorized API for downloading other people's videos. The result links to the original and mentions YouTube Studio for your own videos. | `YOUTUBE_API_KEY` |
| Instagram | Meta `instagram_oembed` | **None.** Same reason. Links to the original. | Meta app with **oEmbed Read** approved through App Review (`META_APP_ID`, `META_APP_SECRET`) |
| Facebook | Meta `oembed_video` / `oembed_post` | **None.** Same reason. | Same Meta app |
| Pinterest | Pinterest API v5 `GET /pins/{id}` | **Image files only**, and only when the API returns media URLs for that pin under your token. Video pins are link-only. | `PINTEREST_ACCESS_TOKEN` (trial access sees limited data; wider access needs Pinterest approval) |

Platforms without credentials report **"Not connected"** on the home page and return a clear `NOT_CONFIGURED` message. Nothing is mocked.

### Testing status (be honest with yourself and your users)

- **Tested:** URL parsing and rejection rules, SSRF address classification, host allow-listing, signed-token tampering/expiry, sanitizers, ISO duration parsing (24 unit tests); typecheck, lint and production build; the running server for validation errors, origin checks, rate limiting (429 with `Retry-After`), download guards, security headers/CSP nonce, dashboard redirect, and desktop + mobile rendering in a real browser.
- **Not tested:** any call to a real YouTube, Meta or Pinterest API, because no credentials were available. Response field handling follows each platform's public docs, so **verify each integration with your own credentials before launch**. The Pinterest field names (`media.images`, `board_owner`) are the most likely to need adjusting.
- **Not tested:** Supabase flows (sign-up, history, settings, account deletion, DB-backed rate limiting, contact storage). They need a Supabase project. Run `supabase/schema.sql` and try each flow once.
- `/dashboard/*` redirects to `/login` when Supabase is not configured.

---

## Folder structure

```
supabase/schema.sql          Tables, RLS policies, signup trigger, rate-limit function
public/theme-init.js         Sets the theme before first paint (CSP-friendly, no inline script)
src/
  middleware.ts              CSP with per-request nonce, session refresh, /dashboard protection
  app/
    page.tsx                 Home: hero, analyzer, capability ledger, features, how it works, FAQ
    login/ signup/           Auth pages (email + password, reset)
    dashboard/               Overview, history, settings (server-rendered, RLS-scoped)
    privacy/ terms/ contact/ Legal pages and contact form
    auth/callback, signout   Email-link exchange and sign-out
    api/analyze              POST: validate → platform service → signed download links
    api/download             GET: verify token → guarded fetch → stream (size capped)
    api/history, settings, account, contact
  lib/
    platforms/               youtube.ts instagram.ts facebook.ts pinterest.ts meta.ts index.ts
    security/                url.ts ssrf.ts token.ts rate-limit.ts request.ts
    supabase/                server.ts browser.ts admin.ts
    env.ts logger.ts errors.ts history.ts types.ts
  components/                home/, dashboard/, auth/, ui/, theme/
tests/                       url.test.ts security.test.ts
```

---

## Setup

Requires Node 18.18+.

```bash
npm install
cp .env.example .env.local     # then fill in values
npm run dev                    # http://localhost:3000
```

### 1. Supabase

1. Create a project at supabase.com.
2. SQL Editor → paste and run `supabase/schema.sql` (safe to re-run).
3. Authentication → URL Configuration: set **Site URL** to your site and add `https://YOUR_DOMAIN/auth/callback` (and `http://localhost:3000/auth/callback`) to **Redirect URLs**.
4. Project Settings → API: copy the URL and anon key into `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and the `service_role` key into `SUPABASE_SERVICE_ROLE_KEY`. **The service-role key is server-only. Never prefix it with `NEXT_PUBLIC_`.**

### 2. Secrets

```bash
openssl rand -hex 32   # → DOWNLOAD_TOKEN_SECRET
openssl rand -hex 16   # → IP_HASH_SALT
```

### 3. Platform credentials (each optional)

- **YouTube:** Google Cloud Console → enable *YouTube Data API v3* → create an API key → `YOUTUBE_API_KEY`. Restrict the key to that API.
- **Instagram + Facebook:** developers.facebook.com → create an app → add the **oEmbed** product → request **oEmbed Read** in App Review → `META_APP_ID`, `META_APP_SECRET`. Until approved, Meta rejects requests and MediaVault says so.
- **Pinterest:** developers.pinterest.com → create an app → generate an access token with pin read scope → `PINTEREST_ACCESS_TOKEN`.

---

## Deploy to Vercel

1. Push the repo to GitHub and import it in Vercel (framework: Next.js, defaults are fine).
2. Add every variable from `.env.example` under Settings → Environment Variables, with `NEXT_PUBLIC_SITE_URL` set to your production URL.
3. Deploy. Then check `/` (the capability panel should show your connected platforms) and `/robots.txt`.
4. Add the production URL to Supabase redirect URLs (step 3 above).

Download streaming runs in Node serverless functions. Large files are limited by your Vercel plan's function duration, which is why `MAX_DOWNLOAD_BYTES` defaults to 500 MB, and today's only downloadable type (Pinterest images) is small.

---

## Security model

- **Input:** links must be `https`, ≤ 2048 chars, no credentials, no custom ports, no IP literals, and the host must match a per-platform allow-list (look-alike domains are rejected). Links are re-built to a canonical form; tracking parameters are dropped. JSON bodies are size-capped and schema-validated (zod); same-origin is enforced on state-changing routes.
- **SSRF:** the server only fetches (a) fixed official API hosts and (b) two user-influenced things: `pin.it` short links and media files. Both go through `safeFetch`, which follows redirects manually, re-checks every hop against an allow-list, and validates the **resolved IP at connection time** (blocks private, loopback, link-local/metadata and reserved ranges, including IPv4-mapped IPv6), which defeats DNS rebinding.
- **Downloads:** clients never supply a file URL. `/api/analyze` returns an HMAC-signed, 15-minute token containing a URL that came from a platform API response; `/api/download` only fetches what a valid token carries, from allow-listed CDNs (`*.pinimg.com`), accepts only `image|video|audio/*` responses, caps size, and requires an explicit "I have the right to download this" confirmation.
- **Rate limiting:** 12 analyses/min and 30 downloads/hour per client (configurable), 3 contact messages/hour. Keys are salted HMACs of the IP, never raw addresses. With the service-role key set, counters live in Postgres (works across serverless instances); without it, an in-memory fallback applies, which is only suitable for local use.
- **Headers:** CSP with a per-request nonce (no `unsafe-inline` for scripts), HSTS, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy, COOP.
- **Data:** Row Level Security restricts history and profiles to their owner; `contact_messages` and `rate_limits` are server-only. Secrets live in environment variables and are never sent to the browser.
- **Logging:** structured, allow-listed fields only (platform, outcome, code, duration). No URLs, titles, IPs or user ids.

Known limits: the in-memory limiter fallback is per-instance; there is no CAPTCHA (the contact form uses a honeypot plus rate limiting); you should add monitoring and review the legal pages for your jurisdiction.

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint (Next config) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |

## Design notes

Palette follows the brief (`#0B0F19`, `#151C2C`, `#6366F1`, `#22C55E`, `#F8FAFC`). Two deliberate adjustments: filled buttons use `#5B5EEC` so white text reaches 4.9:1 contrast (plain `#6366F1` gives 4.47:1), and the light theme uses a darker green for text on white. Typefaces (Instrument Sans, JetBrains Mono) are self-hosted through Fontsource, with no external font requests. Platform marks are simple monograms; MediaVault is not affiliated with any platform and does not use their logos.
