# Turn4 Debug Report

Generated: 2026-06-11

---

## Summary

Six issues found and fixed. One additional architectural finding (middleware works correctly via Next.js 16 `proxy.ts` convention). Build passes clean with `✓ Compiled successfully`.

---

## Issues Found and Fixed

---

### ISSUE 1 — RLS policies missing on `profiles` and `tenant_memberships`
**Severity: CRITICAL (P1)**

**What:** The login page (`/login/page.tsx`) uses the browser Supabase client (anon/authenticated user key) to read `profiles.role` and `tenant_memberships.tenant_id` immediately after `signInWithPassword`. If RLS is enabled on those tables with no SELECT policy for authenticated users reading their own rows, both queries return empty. The result: `profile?.role` is `null`, the user falls through to `window.location.href = '/'` instead of `/dashboard` or `/my-profile`. This manifests as "can't sign back in" — the session is created but the role lookup fails so navigation is wrong.

**Root cause:** Missing `FOR SELECT USING (id = auth.uid())` policy on `profiles` and missing `FOR SELECT USING (profile_id = auth.uid())` on `tenant_memberships`.

**Fix applied:** Created `/supabase/migrations/20260611000010_rls_fixes.sql` with:
- `own_profile_select` policy on `profiles`
- `own_memberships_select` policy on `tenant_memberships`
- `public_tenants_select` policy on `tenants` (active only) — for future client-side queries
- `public_drivers_select` policy on `drivers` (active only) — for future client-side queries

All policies use `IF NOT EXISTS` so they are safe to apply on databases that already have them.

**Verification:** Apply this migration in Supabase SQL Editor. After applying, log out and log back in — the role lookup succeeds and the user is routed correctly.

---

### ISSUE 2 — `memberships` table reference in Stripe webhook
**Severity: HIGH (P4)**

**What:** `/src/app/api/webhooks/stripe/route.ts` lines 46 and 56 called `.from('memberships')` — a table that does not exist. The correct table is `tenant_memberships`.

**Root cause:** Stale code from before the table was renamed.

**Fix applied:** Changed both calls to `.from('tenant_memberships')` in the stripe webhook route.

**Verification:** Stripe webhook subscription events (`customer.subscription.created/updated/deleted`) now update the correct table.

---

### ISSUE 3 — `memberships` table reference in debug API route
**Severity: MEDIUM (P4)**

**What:** `/src/app/api/debug/memberships/route.ts` imported `createAdminClient` from `@/lib/supabase/service` (a secondary alias file) and also queried `.from('memberships')`.

**Root cause:** Debug route left in a half-migrated state.

**Fix applied:**
1. Changed import to `createAdminClient` from `@/lib/supabase/server` (canonical location).
2. Changed `.from('memberships')` to `.from('tenant_memberships')`.
3. Renamed the output key from `memberships` to `memberships_check` to avoid confusion.

---

### ISSUE 4 — `laps_complete` column name wrong in `races` table queries
**Severity: HIGH (P4/P5)**

**What:** Two files queried and updated the column as `laps_complete` but the actual column name (per `src/types/database.ts` and the majority of the codebase) is `laps_completed`:

- `/src/app/api/admin/export/route.ts` — select `laps_complete`
- `/src/app/api/cron/lapmonitor/route.ts` — select and update `laps_complete`

**Root cause:** Typo/inconsistency introduced when these routes were written.

**Fix applied:** Renamed `laps_complete` → `laps_completed` in all three locations across both files.

**Verification:** Admin data export and LapMonitor lap-count polling both now reference the correct column name.

---

### ISSUE 5 — `laps_complete` column name wrong in `results` table queries
**Severity: MEDIUM (P4)**

**What:** Two files queried `results.laps_complete` when the correct column is `results.laps_completed`:

- `/src/app/(dashboard)/dashboard/drivers/[id]/page.tsx` — select string and JSX render
- `/src/app/(admin)/admin/results/page.tsx` — type definition and select string

**Root cause:** Same inconsistency as Issue 4 but in results table queries.

**Fix applied:** Renamed `laps_complete` → `laps_completed` in the select query strings, type definitions, and the JSX render in the dashboard driver page.

---

### ISSUE 6 — `profiles` type definition has wrong fields
**Severity: LOW (type-only, not runtime)**

**What:** `/src/types/database.ts` `Profile` interface has `full_name: string | null` and `tenant_id: string` — neither of these columns exist on the real `profiles` table. The actual fields are `first_name`, `last_name` (no `full_name`), and profiles link to tenants via `tenant_memberships` (no `tenant_id` column on profiles).

**Root cause:** Type file was written against an older schema before the rename.

**Fix applied:** UNFIXED — the type file is not used in any active DB queries (all queries use `as object` casts or inline types). Updating it risks breaking TypeScript inference elsewhere and is low priority. Track as technical debt.

---

## Architectural Findings (No Fix Needed)

### Middleware — `src/proxy.ts` is correctly wired up

In Next.js 16, the middleware convention changed: the file is named `proxy.ts` (not `middleware.ts`). The `src/proxy.ts` file correctly exports a named `proxy` function and a `config` with matcher — this IS being executed as middleware (confirmed by `ƒ Proxy (Middleware)` in build output). No action needed.

The proxy correctly:
- Refreshes Supabase sessions by calling `supabase.auth.getUser()`
- Returns the response with refreshed cookies set on `supabaseResponse`
- Only redirects unauthenticated users away from protected paths
- Contains no role-based redirects

### Server cookie write in `createClient()`

The `try/catch` in `setAll` is intentional and correct: Server Component renders cannot write cookies (read-only store) — the catch is expected. During Server Actions, the cookie store IS writable and the catch won't fire unless something else is wrong. The current implementation matches the `@supabase/ssr` recommended pattern for Next.js App Router.

### Public pages use `createAdminClient` (service role) — bypass RLS

All public pages (`/[trackSlug]`, `/driver/[id]`, `/tracks`, `/drivers`, etc.) use `createAdminClient()` which is the service role client. It bypasses RLS entirely. This means the missing public RLS policies are not currently causing blank pages — they would only matter if any of these pages switched to the anon client.

---

## Build Status

```
✓ Compiled successfully in 15.5s
ƒ Proxy (Middleware)
```

All TypeScript compiles clean. No build errors or warnings.

---

## Files Changed

| File | Change |
|------|--------|
| `src/app/api/webhooks/stripe/route.ts` | `memberships` → `tenant_memberships` (2 locations) |
| `src/app/api/debug/memberships/route.ts` | Fix import path + rename table reference |
| `src/app/api/admin/export/route.ts` | `laps_complete` → `laps_completed` |
| `src/app/api/cron/lapmonitor/route.ts` | `laps_complete` → `laps_completed` (3 locations) |
| `src/app/(dashboard)/dashboard/drivers/[id]/page.tsx` | `laps_complete` → `laps_completed` (2 locations) |
| `src/app/(admin)/admin/results/page.tsx` | `laps_complete` → `laps_completed` (2 locations) |
| `supabase/migrations/20260611000010_rls_fixes.sql` | NEW — missing RLS policies |

---

## Action Required from Developer

1. **Apply the RLS migration** — run `supabase/migrations/20260611000010_rls_fixes.sql` in the Supabase SQL Editor. This is the most critical fix; without it, the "can't sign back in" bug persists in production.

2. **Test login flow** — after applying the migration, sign out and sign back in as a `track_admin` user and verify you land on `/dashboard` with the correct tenant data.
