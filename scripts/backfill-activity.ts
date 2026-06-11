/**
 * One-time backfill: walk every existing completed event, driver, and track
 * and insert the corresponding activity_events rows.
 *
 * Idempotent: skips rows that already exist based on (verb, event_id/actor_driver_id).
 *
 * Run with:
 *   npx tsx scripts/backfill-activity.ts
 */

import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}

const db = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } })

async function alreadyExists(verb: string, eventId: string | null, actorDriverId: string | null): Promise<boolean> {
  let query = db.from('activity_events').select('id', { head: true, count: 'exact' }).eq('verb', verb)
  if (eventId) query = query.eq('event_id', eventId)
  if (actorDriverId) query = query.eq('actor_driver_id', actorDriverId)
  const { count } = await query
  return (count ?? 0) > 0
}

async function backfillEvents() {
  console.log('\n── Backfilling completed events ──')

  const { data: events, error } = await db
    .from('events')
    .select('id, name, event_date, tenant_id, tenants(name, slug, primary_color)')
    .eq('status', 'completed')
    .order('event_date', { ascending: true })

  if (error) { console.error('events query error:', error.message); return }
  console.log(`Found ${events?.length ?? 0} completed events`)

  for (const ev of events ?? []) {
    const eventId = ev.id as string
    const tenantRaw = ev.tenants as unknown
    const tenantArr = Array.isArray(tenantRaw) ? tenantRaw : tenantRaw ? [tenantRaw] : []
    const tenant = (tenantArr[0] ?? null) as { name: string; slug: string; primary_color: string | null } | null
    if (!tenant) continue

    const eventName = ev.name as string
    const tenantId = ev.tenant_id as string
    const occurredAt = (ev.event_date as string | null) ?? new Date().toISOString()

    // Find feature race(s) for this event
    const { data: featureRaces } = await db
      .from('races')
      .select('id, results(driver_id, finishing_position)')
      .eq('event_id', eventId)
      .eq('race_type', 'feature')
      .eq('race_status', 'completed')

    if (!featureRaces?.length) continue

    // Collect winner and podium
    type ResultRow = { driver_id: string; finishing_position: number | null }
    let fieldSize = 0
    let winnerDriverId: string | null = null
    const podiumDriverIds: string[] = []

    for (const race of featureRaces) {
      const r = race as Record<string, unknown>
      const results = (r.results as ResultRow[] | null) ?? []
      const sorted = [...results]
        .filter(res => res.finishing_position != null)
        .sort((a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99))
      fieldSize = Math.max(fieldSize, sorted.length)
      for (const res of sorted.slice(0, 3)) {
        if (!podiumDriverIds.includes(res.driver_id)) podiumDriverIds.push(res.driver_id)
      }
      if (sorted[0] && !winnerDriverId) winnerDriverId = sorted[0].driver_id
    }

    // Fetch podium driver details
    const podiumData: { position: number; driver_name: string; car_number: string; car_color: string }[] = []
    if (podiumDriverIds.length > 0) {
      const { data: driverRows } = await db
        .from('drivers')
        .select('id, first_name, last_name, cars(car_number, color, is_primary)')
        .in('id', podiumDriverIds)

      const driverMap = new Map<string, { name: string; carNumber: string; carColor: string }>()
      for (const d of driverRows ?? []) {
        const dRow = d as Record<string, unknown>
        const carsArr = Array.isArray(dRow.cars) ? (dRow.cars as { car_number: string; color: string | null; is_primary: boolean }[]) : []
        const car = carsArr.find(c => c.is_primary) ?? carsArr[0]
        driverMap.set(dRow.id as string, {
          name: `${dRow.first_name} ${dRow.last_name}`,
          carNumber: car?.car_number ?? '?',
          carColor: car?.color ?? '#E8651A',
        })
      }

      const firstFeature = featureRaces[0] as Record<string, unknown>
      const firstResults = (firstFeature.results as ResultRow[] | null) ?? []
      const sorted = [...firstResults]
        .filter(r => r.finishing_position != null)
        .sort((a, b) => (a.finishing_position ?? 99) - (b.finishing_position ?? 99))
        .slice(0, 3)

      for (const res of sorted) {
        const info = driverMap.get(res.driver_id)
        if (info) {
          podiumData.push({
            position: res.finishing_position ?? 0,
            driver_name: info.name,
            car_number: info.carNumber,
            car_color: info.carColor,
          })
        }
      }
    }

    // Insert event_completed (idempotent)
    if (!(await alreadyExists('event_completed', eventId, null))) {
      await db.from('activity_events').insert({
        verb: 'event_completed',
        headline: `${tenant.name} — ${eventName} went official · ${fieldSize} karts`,
        track_id: tenantId,
        event_id: eventId,
        payload: {
          event_name: eventName,
          track_name: tenant.name,
          track_slug: tenant.slug,
          field_size: fieldSize,
          podium: podiumData,
        },
        is_public: true,
        occurred_at: occurredAt,
      } as object)
      console.log(`  ✓ event_completed: ${eventName} @ ${tenant.name}`)
    } else {
      console.log(`  ─ skip event_completed: ${eventName} @ ${tenant.name}`)
    }

    // Insert driver_won (idempotent: check verb + event_id + actor_driver_id)
    if (winnerDriverId) {
      const winner = podiumData[0]
      if (winner && !(await alreadyExists('driver_won', eventId, winnerDriverId))) {
        await db.from('activity_events').insert({
          verb: 'driver_won',
          headline: `${winner.driver_name} won the feature at ${tenant.name}`,
          actor_driver_id: winnerDriverId,
          track_id: tenantId,
          event_id: eventId,
          payload: {
            driver_name: winner.driver_name,
            driver_id: winnerDriverId,
            car_number: winner.car_number,
            car_color: winner.car_color,
            event_name: eventName,
            track_name: tenant.name,
            track_slug: tenant.slug,
          },
          is_public: true,
          occurred_at: occurredAt,
        } as object)
        console.log(`  ✓ driver_won: ${winner.driver_name}`)
      } else {
        console.log(`  ─ skip driver_won: ${winnerDriverId}`)
      }
    }
  }
}

async function backfillDrivers() {
  console.log('\n── Backfilling drivers ──')

  const { data: drivers, error } = await db
    .from('drivers')
    .select('id, first_name, last_name, created_at, cars(car_number, color, is_primary)')
    .eq('is_active', true)
    .order('created_at', { ascending: true })

  if (error) { console.error('drivers query error:', error.message); return }
  console.log(`Found ${drivers?.length ?? 0} drivers`)

  for (const d of drivers ?? []) {
    const dId = d.id as string
    if (await alreadyExists('driver_joined', null, dId)) {
      console.log(`  ─ skip driver_joined: ${d.first_name} ${d.last_name}`)
      continue
    }

    const carsArr = Array.isArray(d.cars) ? d.cars as { car_number: string; color: string | null; is_primary: boolean }[] : []
    const car = carsArr.find(c => c.is_primary) ?? carsArr[0]

    await db.from('activity_events').insert({
      verb: 'driver_joined',
      headline: `${d.first_name} ${d.last_name} joined Turn4`,
      actor_driver_id: dId,
      payload: {
        driver_name: `${d.first_name} ${d.last_name}`,
        driver_id: dId,
        car_number: car?.car_number ?? '0',
        car_color: car?.color ?? '#E8651A',
      },
      is_public: true,
      occurred_at: d.created_at as string,
    } as object)
    console.log(`  ✓ driver_joined: ${d.first_name} ${d.last_name}`)
  }
}

async function backfillTracks() {
  console.log('\n── Backfilling tracks ──')

  const { data: tracks, error } = await db
    .from('tenants')
    .select('id, name, slug, city, state, primary_color, created_at')
    .eq('is_active', true)
    .order('created_at', { ascending: true })

  if (error) { console.error('tracks query error:', error.message); return }
  console.log(`Found ${tracks?.length ?? 0} tracks`)

  for (const t of tracks ?? []) {
    const tid = t.id as string

    // For tracks, check by verb + track_id (no event_id or actor_driver_id)
    const { count } = await db
      .from('activity_events')
      .select('id', { head: true, count: 'exact' })
      .eq('verb', 'track_joined')
      .eq('track_id', tid)
    if ((count ?? 0) > 0) {
      console.log(`  ─ skip track_joined: ${t.name}`)
      continue
    }

    await db.from('activity_events').insert({
      verb: 'track_joined',
      headline: `${t.name} joined the Turn4 network`,
      track_id: tid,
      payload: {
        track_name: t.name,
        track_slug: t.slug,
        city: t.city ?? null,
        state: t.state ?? null,
        primary_color: t.primary_color ?? null,
      },
      is_public: true,
      occurred_at: t.created_at as string,
    } as object)
    console.log(`  ✓ track_joined: ${t.name}`)
  }
}

async function main() {
  console.log('Turn4 Activity Backfill')
  console.log('========================')
  await backfillTracks()
  await backfillDrivers()
  await backfillEvents()
  console.log('\nDone.')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
