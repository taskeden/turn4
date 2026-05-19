# Turn4 — Racing Never Stops

The complete operating system for race tracks and go kart facilities. Think Shopify for motorsport — one platform, every track, every series, every driver, every fan.

**Domain:** turn4.live  
**Primary market:** Go kart tracks (v1) — dirt oval and asphalt racing (v2)

## What Turn4 Does

- **Kart fleet management** — rental kart status, maintenance tracking, session assignment
- **Arrive-and-drive booking** — online session booking with integrated waivers and Stripe payments
- **Live timing display** — lobby screen with real-time lap times via transponder ingest API
- **Session results** — public leaderboard pages for fans and racers
- **Memberships** — season passes, arrive-and-drive packages, practice passes
- **Track public page** — every track gets `turn4.live/[slug]` with events, results, and standings
- **Points programs** — season standings for any class
- **Financial P&L** — per-event revenue breakdown, season-over-season analytics
- **Multi-tenant** — every track is fully isolated via Supabase RLS

## Tech Stack

- Next.js 16 (App Router)
- Supabase (Postgres + Auth + RLS)
- Prisma 7 ORM
- Tailwind CSS 4
- Stripe (entry fees, session booking, memberships)
- Resend (transactional email)
- Vercel (deployment)

## Getting Started

```bash
# 1. Fill in .env.local with your Supabase credentials
# 2. Run Supabase migrations in order (see below)
# 3. Generate Prisma client
npx prisma generate

# 4. Start dev server
npm run dev
```

## Running Supabase Migrations

Run these SQL files in order via Supabase Dashboard → SQL Editor:

```
001_core.sql
002_drivers.sql
003_events.sql
004_entries_results.sql
005_points_financials.sql
006_rls.sql
007_seed.sql
```

## Environment Variables

See `.env.local` for all required variables. Key ones:

| Variable | Source |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API |
| `DATABASE_URL` | Supabase → Settings → Database → Pooled connection (port 6543) |
| `DIRECT_URL` | Supabase → Settings → Database → Direct connection (port 5432) |
| `STRIPE_SECRET_KEY` | Stripe Dashboard → Developers |
| `RESEND_API_KEY` | resend.com → API Keys |

## Route Structure

```
/                           → redirects to /dashboard or /login
/login                      → auth
/signup                     → onboarding
/dashboard                  → track admin home (fleet status, upcoming sessions)
/dashboard/events           → event/session list
/dashboard/events/new       → create event
/dashboard/events/[id]      → event detail + live scoring
/dashboard/karts            → kart fleet management
/dashboard/drivers          → driver registry
/dashboard/classes          → class configuration
/dashboard/points           → season standings
/dashboard/financials       → P&L dashboard
/dashboard/settings         → track settings
/[trackSlug]                → public track page
/[trackSlug]/events         → public event list
/[trackSlug]/results/[id]   → public results / live leaderboard
/[trackSlug]/standings      → public points standings
/[trackSlug]/book           → session booking
/api/auth/callback          → Supabase auth callback
/api/webhooks/stripe        → Stripe webhook handler
/api/timing/ingest          → Timing hardware data ingest (POST)
```
