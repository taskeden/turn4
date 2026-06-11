import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { DriverDetailClient } from './driver-detail-client'

export type DriverDetail = {
  id: string
  first_name: string | null
  last_name: string | null
  city: string | null
  state: string | null
  bio: string | null
  is_active: boolean
  is_claimed: boolean
  claim_email: string | null
  profile_id: string | null
  career_starts: number | null
  career_wins: number | null
  avatar_url: string | null
  created_at: string
}

export type CarRow = {
  id: string
  car_number: string | null
  color: string | null
  is_primary: boolean | null
  is_active: boolean | null
}

export type ResultRow = {
  id: string
  finishing_position: number | null
  points_earned: number | null
  is_official: boolean | null
  created_at: string
  race_type: string | null
  event_name: string | null
  event_date: string | null
  track_name: string | null
}

export type TrackHistoryRow = {
  tenant_id: string
  starts: number | null
  wins: number | null
  track_name: string | null
}

export type ClaimRow = {
  id: string
  status: string
  created_at: string
  requesting_user_id: string
}

export default async function DriverDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const admin = createAdminClient()

  const { data: driverRaw } = await admin
    .from('drivers')
    .select('id, first_name, last_name, city, state, bio, is_active, is_claimed, claim_email, profile_id, career_starts, career_wins, avatar_url, created_at')
    .eq('id', id)
    .single()

  if (!driverRaw) notFound()

  const driver = driverRaw as unknown as DriverDetail

  const [
    { data: rawCars },
    { data: rawResults },
    { data: rawHistory },
    { data: rawClaims },
  ] = await Promise.all([
    admin.from('cars').select('id, car_number, color, is_primary, is_active').eq('driver_id', id),
    admin
      .from('results')
      .select(`
        id, finishing_position, points_earned, is_official, created_at,
        races(race_type),
        events(name, event_date, tenants(name))
      `)
      .eq('driver_id', id)
      .order('created_at', { ascending: false })
      .limit(20),
    admin.from('driver_track_history').select('tenant_id, starts, wins').eq('driver_id', id),
    admin.from('profile_claims').select('id, status, created_at, requesting_user_id').eq('driver_id', id).order('created_at', { ascending: false }),
  ])

  // Enrich track history with names
  const tenantIds = (rawHistory ?? []).map(h => h.tenant_id as string).filter(Boolean)
  let tenantNameMap: Map<string, string> = new Map()
  if (tenantIds.length > 0) {
    const { data: tenants } = await admin.from('tenants').select('id, name').in('id', tenantIds)
    tenantNameMap = new Map((tenants ?? []).map(t => [t.id as string, t.name as string]))
  }

  const karts: CarRow[] = (rawCars ?? []) as unknown as CarRow[]

  type ResultRaw = {
    id: string
    finishing_position: number | null
    points_earned: number | null
    is_official: boolean | null
    created_at: string
    races: { race_type: string } | null
    events: { name: string; event_date: string | null; tenants: { name: string } | null } | null
  }
  const results: ResultRow[] = ((rawResults ?? []) as unknown as ResultRaw[]).map(r => ({
    id: r.id,
    finishing_position: r.finishing_position,
    points_earned: r.points_earned,
    is_official: r.is_official,
    created_at: r.created_at,
    race_type: r.races?.race_type ?? null,
    event_name: r.events?.name ?? null,
    event_date: r.events?.event_date ?? null,
    track_name: r.events?.tenants?.name ?? null,
  }))

  const trackHistory: TrackHistoryRow[] = (rawHistory ?? []).map(h => ({
    tenant_id: h.tenant_id as string,
    starts: h.starts as number | null,
    wins: h.wins as number | null,
    track_name: tenantNameMap.get(h.tenant_id as string) ?? null,
  }))

  const claims: ClaimRow[] = (rawClaims ?? []) as unknown as ClaimRow[]

  const driverName = [driver.first_name, driver.last_name].filter(Boolean).join(' ') || 'Unknown Driver'

  return (
    <div className="p-8 max-w-6xl space-y-8">
      <nav className="flex items-center gap-2 text-xs text-zinc-600">
        <Link href="/admin" className="hover:text-zinc-400">Admin</Link>
        <span>›</span>
        <Link href="/admin/drivers" className="hover:text-zinc-400">Drivers</Link>
        <span>›</span>
        <span className="text-zinc-400">{driverName}</span>
      </nav>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">{driverName}</h1>
          <p className="text-zinc-500 text-sm mt-1">
            {[driver.city, driver.state].filter(Boolean).join(', ') || 'Location unknown'}
          </p>
          <div className="flex items-center gap-2 mt-2">
            {driver.is_active ? (
              <span className="text-[10px] font-bold text-green-400 bg-green-400/10 border border-green-400/20 px-2 py-0.5 rounded uppercase tracking-wider">Active</span>
            ) : (
              <span className="text-[10px] font-bold text-zinc-500 bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded uppercase tracking-wider">Inactive</span>
            )}
            {driver.is_claimed ? (
              <span className="text-[10px] font-bold text-blue-400 bg-blue-400/10 border border-blue-400/20 px-2 py-0.5 rounded uppercase tracking-wider">Claimed</span>
            ) : (
              <span className="text-[10px] font-bold text-zinc-600 bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded uppercase tracking-wider">Unclaimed</span>
            )}
          </div>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Link
            href={`/admin/drivers/merge?primary=${id}`}
            className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded"
          >
            Merge →
          </Link>
          <Link
            href="/admin/drivers"
            className="text-xs font-semibold text-zinc-500 hover:text-white transition-colors"
          >
            ← All Drivers
          </Link>
        </div>
      </div>

      <DriverDetailClient
        driver={driver}
        karts={karts}
        results={results}
        trackHistory={trackHistory}
        claims={claims}
      />
    </div>
  )
}
