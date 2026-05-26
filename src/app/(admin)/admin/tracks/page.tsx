import { createAdminClient } from '@/lib/supabase/server'
import { TracksTable } from './tracks-table'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TrackRow {
  id: string
  name: string
  city: string | null
  state: string | null
  slug: string
  is_active: boolean
  created_at: string
  driverCount: number
  eventsRun: number
  lastEventDate: string | null
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminTracksPage() {
  const admin = createAdminClient()

  const tenantsRes = await admin
    .from('tenants')
    .select('id, name, city, state, slug, is_active, created_at')
    .order('name')

  const tenants = tenantsRes.data ?? []
  const tenantIds = tenants.map((t) => t.id)

  let driverHistData: { driver_id: string; tenant_id: string }[] = []
  let eventsData: { id: string; tenant_id: string; event_date: string | null; status: string }[] = []

  if (tenantIds.length > 0) {
    const [driverHistRes, eventsRes] = await Promise.all([
      admin
        .from('driver_track_history')
        .select('driver_id, tenant_id')
        .in('tenant_id', tenantIds),
      admin
        .from('events')
        .select('id, tenant_id, event_date, status')
        .in('tenant_id', tenantIds)
        .gte('event_date', '2026-01-01'),
    ])
    driverHistData = (driverHistRes.data ?? []) as typeof driverHistData
    eventsData = (eventsRes.data ?? []) as typeof eventsData
  }

  // Build per-tenant maps
  const driverCountByTenant: Record<string, Set<string>> = {}
  for (const row of driverHistData) {
    if (!row.tenant_id) continue
    if (!driverCountByTenant[row.tenant_id]) driverCountByTenant[row.tenant_id] = new Set()
    driverCountByTenant[row.tenant_id].add(row.driver_id)
  }

  const eventsRunByTenant: Record<string, number> = {}
  const lastEventByTenant: Record<string, string> = {}
  for (const ev of eventsData) {
    if (!ev.tenant_id) continue
    if (ev.status === 'completed') {
      eventsRunByTenant[ev.tenant_id] = (eventsRunByTenant[ev.tenant_id] ?? 0) + 1
    }
    if (ev.event_date) {
      const existing = lastEventByTenant[ev.tenant_id]
      if (!existing || ev.event_date > existing) {
        lastEventByTenant[ev.tenant_id] = ev.event_date
      }
    }
  }

  const tracks: TrackRow[] = tenants.map((t) => ({
    id: t.id,
    name: t.name,
    city: t.city,
    state: t.state,
    slug: t.slug,
    is_active: t.is_active,
    created_at: t.created_at,
    driverCount: driverCountByTenant[t.id]?.size ?? 0,
    eventsRun: eventsRunByTenant[t.id] ?? 0,
    lastEventDate: lastEventByTenant[t.id] ?? null,
  }))

  return (
    <div className="p-8">
      <TracksTable tracks={tracks} />
    </div>
  )
}
