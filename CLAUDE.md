# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

---

## What We Are Building

Turn4 is the operating system for grassroots dirt oval kart racing. Think Shopify meets ESPN for local kart tracks. Two things simultaneously:

1. **A SaaS platform** — track owners run their entire operation from one dashboard: race night management, driver registration, points standings, financials, everything.
2. **A public racing network** — fans, drivers, and tracks all have public profiles. Anyone can find their local track, follow their favorite driver, see live results, check standings — without logging in.

**Mission:** Grow the sport of dirt oval go kart racing by giving every track a professional digital presence and every driver a career profile — for free. Monetize through software subscriptions and custom website builds.

**Current focus:** Dirt oval GO KART racing only. Not full-size cars, not road courses, not rental karting.

**Competitor:** MyRacePass (myracepass.com). We beat them on modern UI, mobile-first, fan network, financial intelligence, and go-kart specificity.

---

## Tech Stack

- Next.js 16 (App Router, Turbopack)
- TypeScript
- Supabase (auth, database, realtime, storage)
- Prisma ORM
- Tailwind CSS
- Stripe (payments — not yet integrated)
- Resend (email — not yet integrated)
- Vercel (hosting)
- GitHub: https://github.com/nmckim3413/turn4

## Live URLs

- Production: https://www.turn4.live
- Supabase: https://boycaubsdmyptpitutkg.supabase.co

---

## PRIORITY 0 — Visual Identity (Do This First)

### Vibe
Backyard grassroots racing meets vintage NASCAR. Dirt, grit, passion, community. **Not Silicon Valley SaaS.** Think Carhartt meets Red Bull meets a dirt oval at sunset. Vintage NASCAR programs from the 70s/80s — bold numbers, checkered patterns, worn textures — but loads in 1 second on a phone.

### Color Palette (replaces electric green)

| Token | Hex | Use |
|---|---|---|
| `racing-orange` | `#E8651A` | Primary CTA, active states, car numbers |
| `chalk` | `#F5F0E8` | Vintage white text, headings |
| `asphalt` | `#1A1A1A` | Main background (warm black) |
| `pit-gray` | `#2D2D2D` | Cards, sidebar |
| `dust` | `#E8E0D0` | Secondary text, borders |
| `racing-yellow` | `#F5C518` | Wins, highlights, scoreboard numbers |
| `caution-red` | `#CC2222` | Cautions, alerts, danger states |
| `green-flag` | `#2D5A1B` | Green flag button, go actions |

### Typography
- **Headlines:** `Bebas Neue` from Google Fonts — bold condensed, feels like old race programs. BIG and FAST.
- **Body:** `Inter` — honest and clear
- **Numbers:** Bold, impactful — car numbers feel painted on
- **Labels/badges:** Uppercase with letter-spacing

### Design Elements
- Checkered flag dividers (CSS only — repeating-linear-gradient with alternating squares)
- Diagonal stripe accents on hero sections (think racing livery)
- Bold thick borders (`border-2` or `border-4`) instead of hairlines
- Racing number badges — car number displayed large in driver's color
- Pill/badge shapes for class names (SP, LM, BSP)
- Worn/textured feel on hero sections via CSS gradients (suggest grit, not sterile)
- Track shape silhouette as subtle background element on track pages

### Per-Section Direction

**Homepage:** Full-width hero, dark asphalt bg, giant "GRASSROOTS RACING LIVES HERE" in Bebas Neue, chalk subhead, one big orange CTA. Stats bar with big yellow numbers on dark bg. Track cards with thick left border in track color. Driver cards with huge car number as hero.

**Dashboard sidebar:** Asphalt color, orange accents, track name in big bold condensed font at top. Race Night button: HUGE, orange, full width — feels like a starter's flag dropping.

**Race Night UI:** Full-screen scoring tower feel. Car numbers massive in their colors. Lap counter like a scoreboard. Caution button: bright yellow, impossible to miss. Green flag: deep racing green, full width.

**Driver Profile:** Car number is the centerpiece — massive, in their color, like door art. Stats as a racing resume. Results table looks like official race results.

**Public Track Page:** Track name huge in condensed font. Their color used boldly. Schedule looks like a race program calendar. Standings like an official points sheet.

### Implementation Checklist
1. Update `tailwind.config.ts` — add the new color palette tokens
2. Add Google Fonts import to `src/app/layout.tsx` — Bebas Neue + Inter
3. Update `src/app/globals.css` — CSS variables for the new palette
4. Update every page: colors, fonts, design elements
5. Mobile-first: 48px tap targets minimum, bottom nav on mobile

---

## Commands

```bash
npm run dev       # Dev server on localhost:3000
npm run build     # Production build — run before every push
npm run lint      # ESLint
```

No test runner configured. Always fix all TypeScript errors before pushing.

---

## Database Schema

### Key Tables

- **tenants** — each track is a tenant (`id, name, slug, type='track', city, state, surface, shape, primary_color, is_active, plan, settings jsonb, description`)
- **profiles** — extends auth.users (`id` matches `auth.users.id`, `email, first_name, last_name, role, is_driver, driver_id, tenant_id`)
- **tenant_memberships** — links profiles to tenants (`profile_id, tenant_id, role, status`)
- **drivers** — global driver registry (`id, profile_id, first_name, last_name, city, state, avatar_url, bio, career_starts, career_wins, career_top5s, career_top10s, is_active`)
- **cars** — driver's karts (`driver_id, car_number, color, make, is_primary, is_active`)
- **events** — race nights (`tenant_id, name, slug, event_type, start_date, status, surface_condition, spectator_price, pit_pass_price, total_purse, settings jsonb, description`)
- **classes** — racing classes per track (`tenant_id, name, short_name, color, sort_order, is_active`)
- **event_classes** — which classes run at each event (`event_id, class_id, tenant_id, status, heat_race_laps, b_main_laps, feature_laps, entry_fee, total_purse, purse_breakdown jsonb`)
- **entries** — driver registrations (`event_id, event_class_id, tenant_id, driver_id, car_id, car_number, pill_number, status, tech_passed, entry_fee_paid, payment_method`)
- **races** — individual races (`event_class_id, event_id, tenant_id, race_type, laps_scheduled, laps_complete, status, started_at, completed_at`)
- **lineups** — starting positions (`race_id, entry_id, tenant_id, starting_position`)
- **results** — finishing positions (`race_id, entry_id, event_id, event_class_id, driver_id, tenant_id, finishing_position, status, laps_complete, points_earned, payout_amount, payout_paid, is_official`)
- **points_programs** — configurable points (`tenant_id, class_id, name, season_year, points_scale jsonb, bonus_points jsonb`)
- **points_standings** — current standings (`points_program_id, driver_id, tenant_id, position, points_total, events_started, wins, top5s, top10s`)
- **event_financials** — P&L per event (`event_id, tenant_id, entry_fees_collected, spectator_revenue, purse_paid_out, officials_paid, total_revenue, total_expenses, net_profit`)
- **sponsors** — track sponsors (`tenant_id, name, contact_email, logo_url, annual_value, deliverables jsonb`)
- **announcements** — platform announcements (`title, message, audience, sent_by`)
- **driver_track_history** — stats per driver per track (`driver_id, tenant_id, starts, wins, top5s, top10s`)

### Important IDs

- The Handle test tenant: `b2000000-0000-0000-0000-000000000001` (may be empty/deleted — **do not hardcode**)
- Nolan admin: `n.mckim11@gmail.com` — role: `super_admin`
- Nolan driver: `nolan@turn4.live` — role: `driver`, car #7, orange `#F26419`

### User Roles

| Role | Login | Destination |
|---|---|---|
| `super_admin` | `/admin/login` | `/admin` |
| `track_admin` | `/login` | `/dashboard` |
| `driver` | `/login` | `/my-profile` |
| `fan` | — | no dashboard |

---

## Routing Architecture

### Public Routes (no auth required)

- `/` — homepage (fan-facing network, NOT a software pitch)
- `/login`, `/signup`
- `/onboarding` — track self-onboarding wizard
- `/drivers/join`, `/drivers/onboarding`
- `/tracks` — all tracks on network
- `/drivers` — all drivers on network
- `/drivers/[driverId]` — public driver profile
- `/[trackSlug]` — public track page
- `/[trackSlug]/results/[eventId]`
- `/[trackSlug]/standings`
- `/[trackSlug]/events`
- `/[trackSlug]/live` — live leaderboard
- `/[trackSlug]/register/[eventSlug]` — driver registration form
- `/api/v1/*` — public API

### Protected Routes

- `/` (when logged in as track_admin) — dashboard
- `/events/*`, `/drivers/*` (admin), `/race-night/*`, `/points`, `/financials`, `/settings`, `/import`
- `/my-profile`, `/my-profile/edit`
- `/admin/*` — super admin panel

### Proxy / Middleware (`src/proxy.ts`)

Keep it **simple** — only two jobs:
1. Refresh Supabase session
2. Redirect unauthenticated users away from protected routes

**Do NOT** do role-based routing in the proxy. Handle all role-based redirects inside pages.

---

## Code Rules — Never Violate

### 1. Server vs Client Components
- `page.tsx` files are Server Components
- Server Components fetch data and pass **serializable props only** (strings, numbers, booleans, plain objects, arrays)
- **Never pass functions as props** from Server → Client Components
- Client Components have `'use client'` at the top
- Mutations go through server actions with `'use server'`

### 2. Data Fetching
- Always use `createAdminClient()` for server-side queries (bypasses RLS)
- Never use the anon client for server-side data fetching
- Separate queries and merge in JS — avoid complex joins that fail

### 3. Tenant Scoping
- Get active tenant from cookie: `cookieStore.get('active_tenant_id')?.value`
- **Never hardcode any tenant ID**
- If no active tenant and role is `track_admin`: `redirect('/onboarding')`

### 4. Error Handling
- Null check every date, number, string before using
- Every date function handles null: `if (!date) return 'TBD'`
- Every page has an empty state — never show a blank screen
- Every form has loading state, success state, error state

### 5. Valid Schema Only
- Only insert/update columns that exist in the database
- **Invalid columns** (do not use): `events.notes` (use `description`), `events.doors_open` (use `gates_open_at`), `tenants.track_length` (use `settings` jsonb), `profiles.full_name` (use `first_name + last_name`), `profiles.tenant_id` (use `tenant_memberships`)

### 6. Auth User Creation
- `profiles.id` **must** equal `auth.users.id`
- Create auth user first, then profile
- A database trigger auto-creates profile on auth signup
- Never manually insert profiles with a generated UUID

### 7. No Debug Logs
- Remove all `=== LAYOUT DEBUG ===` console.logs before pushing

---

## Key File Locations

- `src/proxy.ts` — middleware (keep simple)
- `src/lib/supabase/server.ts` — `createServerClient` and `createAdminClient`
- `src/lib/constants/tenant.ts` — tenant constants
- `src/app/(dashboard)/` — track admin pages
- `src/app/(public)/` — public-facing pages
- `src/app/admin/` — super admin panel
- `src/app/my-profile/` — driver dashboard
- `src/app/actions/` — all server actions

---

## Current State

### Working
- Auth (login, signup, session management)
- Admin login at `/admin/login`, admin dashboard at `/admin`
- Track onboarding wizard at `/onboarding`
- Driver signup at `/drivers/join`
- Driver profile at `/my-profile`
- Public driver profiles at `/drivers/[id]`
- Dashboard for track admins
- Events page (create, edit, delete)
- Drivers page (list, add)
- Points standings page
- Race night check-in (partial)
- Deployed at turn4.live on Vercel

### Broken / Incomplete
- Race night flow stages 2–7 not fully working
- After onboarding, track admin lands on homepage instead of dashboard
- Public track pages at `/[trackSlug]` may 404
- `/tracks` page may not exist
- `/drivers` public page may redirect to login
- Dashboard not properly scoped to active tenant (some pages hardcoded to The Handle)
- Driver registration form at `/[trackSlug]/register/[eventSlug]` not built
- Live leaderboard at `/[trackSlug]/live` not built
- Financial data entry not working
- CSV import not built
- Stripe and Resend not integrated

---

## Priority Roadmap

### PRIORITY 0 — Visual Redesign (Before Anything Else)
Complete visual identity overhaul per the design brief above. Grassroots racing culture, not SaaS. See the full brief in the Priority 0 section.

### Priority 1 — Fix Core Flows
1. After onboarding → land on dashboard with correct tenant data
2. Public routes accessible without login (`/tracks`, `/drivers`, `/[trackSlug]`)
3. Race night stages 2–7 fully working end to end
4. Points auto-calculate after official results posted

### Priority 2 — Track Owner Experience
1. Complete race night flow — all 7 stages save to database correctly
2. Event creation fully working with all fields
3. Financial dashboard — enter and view event P&L
4. Driver management — add, edit, view all drivers at this track
5. Settings — edit track info, classes, points program, branding
6. Registration link generation per event
7. CSV import for drivers and results

### Priority 3 — Driver Experience
1. Driver registration form at `/[trackSlug]/register/[eventSlug]`
2. Claim past results
3. Points standings on driver profile
4. Share profile card generation

### Priority 4 — Fan Experience
1. Stunning homepage that showcases the network
2. Public track pages
3. Live leaderboard during feature race
4. Search across tracks and drivers

### Priority 5 — Admin Panel
1. All `/admin/*` pages fully functional
2. Impersonate any track
3. Manage all users, tracks, drivers
4. Send announcements

---

## Backend Features to Build (Priority 2–5)

1. **Points calculation engine** — automatic after official results post, handles throwaway rounds, bonus points, hard charger, laps led bonuses
2. **Real-time race night** — Supabase realtime subscriptions, live leaderboard updates lap by lap
3. **Timing hardware integration** — LapMonitor API polling (The Handle: track ID `199025113` at `lapmonitor.live`), transponder → driver matching, insert lap times
4. **Driver registration system** — full online reg at `/[trackSlug]/register/[eventSlug]`
5. **Race night server actions** — all 7 stages: check-in, pill draw, heat lineups, heat results, B-main, feature live scoring, official results + payouts
6. **Auto standings update** — points_standings updates when results post, public page reflects immediately
7. **Payout calculator** — from purse breakdown config, printable payout sheet, mark drivers paid
8. **Financial tracking** — attendance + revenue entry, auto P&L
9. **Notification stubs** — Resend email for registration open, results posted, rain out
10. **Digital waiver** — sign on registration, stored with entry, visible at check-in
11. **CSV import** — drivers, results, standings, schedule
12. **Public API** — `/api/v1/[trackSlug]/results|standings|events|drivers` clean JSON
13. **Embed widget** — one line of code, live results/standings/schedule on external sites
14. **Season narrative engine** — auto-generate post-race text summary for public track page
15. **Head-to-head stats** — direct meetings, H2H record, avg finishing position
16. **Streak tracking** — consecutive starts/top5s/wins, shown on driver profiles
17. **Track records** — fastest lap per class, updated from timing data
18. **Hard charger award** — most positions gained per feature, auto bonus points
19. **Multi-class support** — each class has its own heats/B-main/feature, points separate
20. **Provisional starting spots** — points leaders who miss heats get auto provisionals

---

## Business Model

- **Free** — public page at `turn4.live/your-slug`
- **Starter $99/mo** — race night software, basic features
- **Pro $249/mo** — full platform including financials
- **Elite $499/mo** — everything + managed digital presence
- **Custom website build $750** — their own domain, Turn4 powers the backend
- Target market: dirt oval go kart tracks, starting in midwest USA

## First Customer

The Handle (YardKartz) — Westville, IN — Mad Mike Miller  
Next race: June 6, 2026 | Classes: Handle Stock Predator only  
Contact: mike.glrra28@gmail.com
