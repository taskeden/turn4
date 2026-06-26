# Turn4 — Migration Off Manus → Next.js + Supabase + Vercel
*Author: planning session 2026-06-24 · Owner: Nolan McKim*

## The decision (committed)
- **Destination:** `~/turn4` (Next.js 16 + Prisma + Supabase + Vercel) — the future-proof stack.
  Its schema already supports the business model (memberships, classes, series, financials, paid entries).
- **Exit urgency:** HIGH — need off Manus ASAP.

## The core tension (read this first)
These two goals **conflict**: finishing `~/turn4` to race-night parity is ~6–8 weeks of work
(it's currently ~45% parity overall, **~35% on the race-night critical path**), but "off Manus ASAP"
cannot wait 6–8 weeks. **You cannot have both at once.** This plan resolves it by *decoupling the
data/asset dependency (movable now) from the runtime rebuild (the slow part)* and forcing one
explicit decision about the interim runtime.

## Current state (verified 2026-06-24)
- **Live app** = `~/turn4-live` (Vite + tRPC + Drizzle/**MySQL**, hosted on Manus/Forge).
  Feature-complete, 32 tests, runs the June 27 night. Forge coupling is concentrated in `server/_core/`
  (auth = `oauth.ts`/`sdk.ts`, storage = `storage.ts` via `BUILT_IN_FORGE_API`, plus llm/maps/voice/notify proxies).
- **Rebuild** = `~/turn4` (60 pages, 14 API routes). Race-night path incomplete.
- **Supabase `turn4` project** = `boycaubsdmyptpitutkg` (us-west-1). Full schema + RLS applied.
  Data partially loaded: **8 drivers, 4 tenants, 3 profiles, 2 import_jobs; 0 events/results/standings.**
- **Data volume is tiny** (18 drivers / 3 tracks / 15 results / 2 events in the live MySQL export) —
  data migration is a non-event. The hard part is auth + storage + app code, not data.

---

## DECISION REQUIRED: the interim runtime
Because exit is HIGH urgency but the destination is 6–8 weeks out, pick one:

- **Option 1 — Bridge (recommended):** spend ~1 week lifting `~/turn4-live` off Forge so it runs on
  Supabase + a host you control (interim), THEN build `~/turn4` in parallel. Satisfies both goals;
  more total work. The bridge = swap Forge auth→Supabase Auth, Forge storage→Supabase Storage,
  MySQL→Supabase Postgres, deploy the Node/tRPC server to Railway/Render/Fly (or Vercel functions).
- **Option 2 — Tolerate Manus during the build:** accept ~6–8 more weeks on Manus, de-risk that window
  with continuity (below), and cut straight to `~/turn4`. Less total work; does NOT satisfy "off ASAP."

> If the "ASAP" is driven by cost/lock-in/reliability fear, Option 1 is the answer. If it's a general
> preference, Option 2 is leaner. **This is the one open question gating the next month.**

---

## PHASE 0 — Continuity & de-risk (DO THIS WEEK, parallel to race night)
Guarantees you survive a Manus outage regardless of which option you pick.
1. [ ] Confirm the full data export is current (`~/Downloads/turn4_db_export.zip`, dated 2026-06-23). Re-export after June 27 so the live night's data is captured.
2. [ ] Finish loading the export into the `turn4` Supabase project: events, race_sessions→races, **results**, rsvps, follows are all still 0 rows. Map MySQL int IDs → Postgres uuids (keep an id-map table).
3. [ ] Snapshot Forge storage assets (driver avatars, track banners) — some already on `boycaubsdmyptpitutkg.supabase.co/storage`; pull the rest out of Forge S3 before losing access.
4. [ ] Verify you can authenticate to the Supabase project and run `supabase db dump` for backups.

## PHASE 1 — (Option 1 only) Bridge the working app off Forge (~1–2 weeks)
Replace the `server/_core` Forge dependencies in a copy of `~/turn4-live`:
1. [ ] **DB:** Drizzle `mysql` → `postgres` dialect; point `DATABASE_URL` at Supabase; translate schema (the `001…007_*.sql` Postgres files are a starting point). Run on the Phase-0 migrated data.
2. [ ] **Auth:** replace `_core/oauth.ts` + `_core/sdk.ts` (Forge OAuth/JWT) with Supabase Auth (session cookies). Preserve the email→track auto-link behavior.
3. [ ] **Storage:** replace `storage.ts` Forge-presign with Supabase Storage signed uploads.
4. [ ] **Strip unused Forge proxies:** audit `_core/{llm,map,voice,imageGeneration,dataApi,heartbeat}.ts` — most are template dead weight; delete what's unused (win cards use `shareCard.ts` SVG, not Forge image-gen).
5. [ ] **Deploy:** Node server → Railway/Render/Fly (or adapt tRPC to Vercel functions); Vite client → Vercel/static. Point a temp domain, verify a full night flow.
6. [ ] Cut `turn4.live` DNS to the bridge. **You are now off Manus.**

## PHASE 2 — Build `~/turn4` to race-night parity (~5–7 weeks)
Use spec-driven, goal-conditioned builds (your AI-native method). Port the proven logic from
`~/turn4-live` rather than reinventing it. P0 = blocks a live night; P1 = needed before cutover.

| Pri | Gap in `~/turn4` | Port from `~/turn4-live` reference |
|-----|------------------|-------------------------------------|
| 🔴 P0 | Fuzzy driver matching (0%) | `server/db.ts` `rankDriverMatches()` + `shared/` levenshtein |
| 🔴 P0 | Race-night stages 2–7 don't persist races/lineups/results | `server/routers.ts` `results.submit` |
| 🔴 P0 | Standings auto-calc on result post | `server/db.ts` `recomputeDriverStats()` / standings |
| 🔴 P0 | goLive/endLive session lifecycle (UI flow) | `server/routers.ts` `goLive`/`endLive`, `LiveResults.tsx` |
| 🟠 P1 | CSV import commit pipeline | `shared/csv.ts` + `results.submit` |
| 🟠 P1 | Realtime live results (use Supabase Realtime, not polling) | `LiveResults.tsx` |
| 🟠 P1 | Notifications + activity feed server actions | `server/_core/notification.ts`, `routers.ts` |
| 🟡 P2 | Win/share cards (SVG) | `server/shareCard.ts` |

Apply the **idempotency lesson** from the live app while porting: make `results.submit` and the
session-create path idempotent so a flaky-connection re-tap can't double-post (the live app's
`incrementDriverStats` was additive-only — use recompute-from-rows in turn4 instead).

## PHASE 3 — Cutover
1. [ ] Feature-parity QA `~/turn4` vs `~/turn4-live` (use the gap table).
2. [ ] Full data migration re-run from the latest Manus export → Supabase.
3. [ ] **Proving night** on `~/turn4` (dress rehearsal on real devices — never cut over unproven).
4. [ ] Flip `turn4.live` DNS to the Vercel deployment.
5. [ ] Decommission Manus/Forge + the bridge.

## Open questions
- Interim runtime: **Option 1 (bridge) or Option 2 (tolerate Manus)?** ← gates Phase 1.
- Host for the bridge server if Option 1 (Railway / Render / Fly / Vercel functions)?
- What's actually driving "off Manus ASAP" (cost / lock-in / reliability)? Determines how hard to push Phase 1.
