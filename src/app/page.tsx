import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import HomeSearch from '@/components/public/home-search'
import HeroBackground from '@/components/public/hero-background'
import { PublicNavbar } from '@/components/nav/public-navbar'
import { NetworkFeed, type ActivityEvent } from '@/components/public/network-feed'

export const metadata: Metadata = {
  title: 'Turn4 — Grassroots Racing Lives Here',
  description: 'Live results, points standings, and driver profiles for dirt oval kart tracks. Follow your track and driver on Turn4.',
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface FeaturedTrack {
  id: string
  name: string
  city: string | null
  state: string | null
  slug: string
  driverCount: number
  nextEvent: { name: string; date: string } | null
}

interface RecentResult {
  eventId: string
  eventName: string
  eventDate: string
  trackName: string
  trackSlug: string
  winner: { name: string; carNumber: string; carColor: string } | null
}

interface PointsCard {
  trackName: string
  trackSlug: string
  programId: string
  className: string
  top3: { position: number; driverName: string; carNumber: string; carColor: string; points: number }[]
}

interface SpotlightDriver {
  id: string
  name: string
  carNumber: string
  carColor: string
  city: string | null
  trackName: string | null
  trackSlug: string | null
  wins: number
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  })
}

function fmtShortDate(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 10_000) return `${Math.round(n / 1000)}K`
  return n.toLocaleString()
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  let fanUserId: string | null = null
  let followedTrackIds: string[] = []
  let followedDriverIds: string[] = []

  if (user) {
    const admin = createAdminClient()
    const { data: profile } = await admin
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()
    const role = profile?.role as string | undefined
    if (role === 'admin' || role === 'super_admin') redirect('/admin')
    if (role === 'driver') redirect('/my-profile')
    // track_admin/staff → dashboard; fans stay here and see the personalized feed
    if (role && role !== 'fan') redirect('/dashboard')
    // No role on profile — check any membership and send to dashboard
    if (!role) {
      const { data: membership } = await admin
        .from('tenant_memberships')
        .select('tenant_id')
        .eq('profile_id', user.id)
        .maybeSingle()
      if (membership?.tenant_id) redirect('/dashboard')
    }
    // Fan or no-role user: fetch their follows for the personalized tab
    fanUserId = user.id
    const { data: followsRaw } = await admin
      .from('follows')
      .select('followable_type, followable_id')
      .eq('follower_user_id', user.id)
    for (const f of followsRaw ?? []) {
      if ((f.followable_type as string) === 'track') followedTrackIds.push(f.followable_id as string)
      else if ((f.followable_type as string) === 'driver') followedDriverIds.push(f.followable_id as string)
    }
  }

  const admin = createAdminClient()
  const today = new Date().toISOString().slice(0, 10)

  // ── Activity feed ─────────────────────────────────────────────────────────
  const { data: activitiesRaw } = await admin
    .from('activity_events')
    .select('id, verb, actor_driver_id, track_id, event_id, headline, payload, occurred_at')
    .eq('is_public', true)
    .order('occurred_at', { ascending: false })
    .limit(20)
  const activities = (activitiesRaw ?? []) as ActivityEvent[]

  // ── Batch 1: independent reads ────────────────────────────────────────────
  const [
    trackCountRes,
    driverCountRes,
    raceCountRes,
    resultsCountRes,
    tenantsRes,
    recentEventsRes,
    standingsRes,
    spotlightDriversRes,
    favDriversRes,
  ] = await Promise.all([
    admin.from('tenants').select('*', { count: 'exact', head: true }).eq('is_active', true),
    admin.from('drivers').select('*', { count: 'exact', head: true }).eq('is_active', true),
    admin.from('races').select('*', { count: 'exact', head: true }).eq('status', 'complete'),
    admin.from('results').select('*', { count: 'exact', head: true }),
    admin.from('tenants').select('id, name, city, state, slug').eq('is_active', true).limit(8),
    admin.from('events')
      .select('id, name, event_date, tenant_id, tenants(name, slug)')
      .eq('status', 'completed')
      .order('event_date', { ascending: false })
      .limit(5),
    admin.from('series')
      .select('id, tenant_id:owner_tenant_id, tenants:owner_tenant_id(name, slug), points_programs(id, classes(name), points_standings(id, position, points_total, wins, driver_id))')
      .eq('is_active', true)
      .order('season_year', { ascending: false }),
    admin.from('drivers')
      .select('id, first_name, last_name, city, avatar_url, cars(car_number, color, is_primary)')
      .eq('is_active', true)
      .limit(6),
    admin.from('drivers')
      .select('favorite_track_id')
      .not('favorite_track_id', 'is', null)
      .eq('is_active', true),
  ])

  const trackCount = trackCountRes.count ?? 0
  const driverCount = driverCountRes.count ?? 0
  const raceCount = raceCountRes.count ?? 0
  const resultsCount = resultsCountRes.count ?? 0

  const rawTenants = tenantsRes.data ?? []
  const tenantIds = rawTenants.map(t => t.id as string)
  const rawRecentEvents = recentEventsRes.data ?? []
  const recentEventIds = rawRecentEvents.map(e => e.id as string)
  const rawSpotlightDrivers = spotlightDriversRes.data ?? []
  const spotlightDriverIds = rawSpotlightDrivers.map(d => d.id as string)

  // ── Batch 2: enrichment ───────────────────────────────────────────────────
  const [
    nextEventsRes,
    driverHistoryForTracksRes,
    featureRacesRes,
    spotlightHistoryRes,
  ] = await Promise.all([
    tenantIds.length > 0
      ? admin.from('events')
          .select('id, name, event_date, tenant_id')
          .in('tenant_id', tenantIds)
          .gte('event_date', today)
          .neq('status', 'completed')
          .neq('status', 'cancelled')
          .order('event_date', { ascending: true })
      : Promise.resolve({ data: [] as { id: string; name: string; event_date: string; tenant_id: string }[] }),
    tenantIds.length > 0
      ? admin.from('driver_track_history').select('driver_id, tenant_id').in('tenant_id', tenantIds)
      : Promise.resolve({ data: [] as { driver_id: string; tenant_id: string }[] }),
    recentEventIds.length > 0
      ? admin.from('races')
          .select('id, event_id')
          .in('event_id', recentEventIds)
          .eq('race_type', 'feature')
          .eq('status', 'complete')
      : Promise.resolve({ data: [] as { id: string; event_id: string }[] }),
    spotlightDriverIds.length > 0
      ? admin.from('driver_track_history').select('driver_id, tenant_id').in('driver_id', spotlightDriverIds)
      : Promise.resolve({ data: [] as { driver_id: string; tenant_id: string }[] }),
  ])

  const rawNextEvents = nextEventsRes.data ?? []
  const rawDriverHistory = driverHistoryForTracksRes.data ?? []
  const rawFeatureRaces = featureRacesRes.data ?? []
  const rawSpotlightHistory = spotlightHistoryRes.data ?? []

  const featureRaceIds = rawFeatureRaces.map(r => r.id as string)
  const spotlightTenantIdSet = new Set(rawSpotlightHistory.map(h => h.tenant_id as string))

  // ── Batch 3: final enrichment ─────────────────────────────────────────────
  const [
    winnersRes,
    spotlightTenantsRes,
    spotlightWinsRes,
  ] = await Promise.all([
    featureRaceIds.length > 0
      ? admin.from('results')
          .select('race_id, driver_id, drivers(first_name, last_name, cars(car_number, color, is_primary))')
          .eq('finishing_position', 1)
          .in('race_id', featureRaceIds)
      : Promise.resolve({ data: [] }),
    spotlightTenantIdSet.size > 0
      ? admin.from('tenants')
          .select('id, name, slug')
          .in('id', [...spotlightTenantIdSet])
      : Promise.resolve({ data: [] as { id: string; name: string; slug: string }[] }),
    // Wins for spotlight drivers: feature results position=1
    spotlightDriverIds.length > 0 && featureRaceIds.length > 0
      ? admin.from('results')
          .select('driver_id')
          .in('driver_id', spotlightDriverIds)
          .eq('finishing_position', 1)
          .in('race_id', featureRaceIds)
      : Promise.resolve({ data: [] as { driver_id: string }[] }),
  ])

  // ── Assemble: Featured Tracks ─────────────────────────────────────────────
  const nextEventByTenant: Record<string, { name: string; date: string }> = {}
  for (const ev of rawNextEvents) {
    const tid = ev.tenant_id as string
    if (!nextEventByTenant[tid]) {
      nextEventByTenant[tid] = { name: ev.name as string, date: ev.event_date as string }
    }
  }
  const driverUniqueByTenant: Record<string, Set<string>> = {}
  for (const h of rawDriverHistory) {
    const tid = h.tenant_id as string
    const did = h.driver_id as string
    if (!driverUniqueByTenant[tid]) driverUniqueByTenant[tid] = new Set()
    driverUniqueByTenant[tid].add(did)
  }
  const featuredTracks: FeaturedTrack[] = rawTenants.slice(0, 6).map(t => ({
    id: t.id as string,
    name: t.name as string,
    city: t.city as string | null,
    state: t.state as string | null,
    slug: t.slug as string,
    driverCount: driverUniqueByTenant[t.id as string]?.size ?? 0,
    nextEvent: nextEventByTenant[t.id as string] ?? null,
  }))

  // ── Assemble: Recent Results ──────────────────────────────────────────────
  const raceIdByEventId: Record<string, string> = {}
  for (const r of rawFeatureRaces) {
    raceIdByEventId[r.event_id as string] = r.id as string
  }
  type WinnerRaw = { race_id: string; driver_id: string; drivers: { first_name: string; last_name: string; cars: { car_number: string; color: string | null; is_primary: boolean }[] } | null }
  const winnerByRaceId: Record<string, { name: string; carNumber: string; carColor: string }> = {}
  for (const w of (winnersRes.data ?? []) as unknown as WinnerRaw[]) {
    const drv = w.drivers
    if (!drv) continue
    const cars = drv.cars ?? []
    const car = cars.find(c => c.is_primary) ?? cars[0]
    winnerByRaceId[w.race_id] = {
      name: `${drv.first_name} ${drv.last_name}`,
      carNumber: car?.car_number ?? '?',
      carColor: car?.color ?? '#ff5a1f',
    }
  }
  const recentResults: RecentResult[] = rawRecentEvents.map(ev => {
    const tenant = ev.tenants as unknown as { name: string; slug: string } | null
    const raceId = raceIdByEventId[ev.id as string]
    return {
      eventId: ev.id as string,
      eventName: ev.name as string,
      eventDate: ev.event_date as string,
      trackName: tenant?.name ?? 'Unknown',
      trackSlug: tenant?.slug ?? '',
      winner: raceId ? (winnerByRaceId[raceId] ?? null) : null,
    }
  })

  // ── Assemble: Points Cards ────────────────────────────────────────────────
  type SeriesRaw = {
    id: string
    tenant_id: string
    tenants: { name: string; slug: string } | null
    points_programs: {
      id: string
      classes: { name: string } | null
      points_standings: { id: string; position: number | null; points_total: number | null; wins: number | null; driver_id: string }[]
    }[]
  }
  // Collect all driver IDs from standings to enrich later
  const allStandingDriverIds = new Set<string>()
  for (const series of ((standingsRes.data ?? []) as unknown as SeriesRaw[])) {
    for (const prog of series.points_programs ?? []) {
      for (const s of prog.points_standings ?? []) {
        if (s.driver_id) allStandingDriverIds.add(s.driver_id)
      }
    }
  }
  // Fetch cars for all standing drivers
  const standingDriverIds = [...allStandingDriverIds]
  const [standingDriversRes, standingCarsRes] = standingDriverIds.length > 0
    ? await Promise.all([
        admin.from('drivers').select('id, first_name, last_name').in('id', standingDriverIds),
        admin.from('cars').select('driver_id, car_number, color').in('driver_id', standingDriverIds).eq('is_primary', true),
      ])
    : [{ data: [] }, { data: [] }]

  const standingDriverNameMap: Record<string, string> = {}
  for (const d of standingDriversRes.data ?? []) {
    standingDriverNameMap[d.id as string] = `${d.first_name} ${d.last_name}`
  }
  const standingCarMap: Record<string, { number: string; color: string }> = {}
  for (const c of standingCarsRes.data ?? []) {
    standingCarMap[c.driver_id as string] = { number: c.car_number as string, color: (c.color as string) ?? '#ff5a1f' }
  }

  const seenPrograms = new Set<string>()
  const pointsCards: PointsCard[] = []
  for (const series of ((standingsRes.data ?? []) as unknown as SeriesRaw[])) {
    const tenant = series.tenants
    if (!tenant) continue
    for (const prog of series.points_programs ?? []) {
      if (seenPrograms.has(prog.id)) continue
      seenPrograms.add(prog.id)
      const sorted = [...(prog.points_standings ?? [])]
        .filter(s => s.position != null)
        .sort((a, b) => (a.position ?? 99) - (b.position ?? 99))
        .slice(0, 3)
      if (sorted.length === 0) continue
      pointsCards.push({
        trackName: tenant.name,
        trackSlug: tenant.slug,
        programId: prog.id,
        className: prog.classes?.name ?? 'Championship',
        top3: sorted.map(s => ({
          position: s.position ?? 0,
          driverName: standingDriverNameMap[s.driver_id] ?? 'Unknown',
          carNumber: standingCarMap[s.driver_id]?.number ?? '?',
          carColor: standingCarMap[s.driver_id]?.color ?? '#ff5a1f',
          points: s.points_total ?? 0,
        })),
      })
    }
  }

  // ── Assemble: Driver Spotlight ────────────────────────────────────────────
  const spotlightTenantMap: Record<string, { name: string; slug: string }> = {}
  for (const t of spotlightTenantsRes.data ?? []) {
    spotlightTenantMap[t.id] = { name: t.name, slug: t.slug }
  }
  const driverTrackMap: Record<string, string> = {}
  for (const h of rawSpotlightHistory) {
    const did = h.driver_id as string
    if (!driverTrackMap[did]) driverTrackMap[did] = h.tenant_id as string
  }
  const winsByDriver: Record<string, number> = {}
  for (const r of (spotlightWinsRes.data ?? []) as { driver_id: string }[]) {
    winsByDriver[r.driver_id] = (winsByDriver[r.driver_id] ?? 0) + 1
  }
  const driverSpotlight: SpotlightDriver[] = rawSpotlightDrivers.map(d => {
    type DriverWithCars = { id: string; first_name: string; last_name: string; city: string | null; avatar_url?: string | null; cars?: { car_number: string; color: string | null; is_primary: boolean }[] }
    const drv = d as unknown as DriverWithCars
    const cars = drv.cars ?? []
    const car = cars.find(c => c.is_primary) ?? cars[0]
    const tenantId = driverTrackMap[drv.id]
    const tenant = tenantId ? spotlightTenantMap[tenantId] : null
    return {
      id: drv.id,
      name: `${drv.first_name} ${drv.last_name}`,
      carNumber: car?.car_number ?? '?',
      carColor: car?.color ?? '#ff5a1f',
      city: drv.city ?? null,
      trackName: tenant?.name ?? null,
      trackSlug: tenant?.slug ?? null,
      wins: winsByDriver[drv.id] ?? 0,
    }
  })

  // ── Assemble: Popular Tracks ─────────────────────────────────────────────
  const trackFavCount: Record<string, number> = {}
  for (const d of (favDriversRes.data ?? []) as { favorite_track_id: string }[]) {
    const tid = d.favorite_track_id
    trackFavCount[tid] = (trackFavCount[tid] ?? 0) + 1
  }
  const topTrackIds = Object.entries(trackFavCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 6)
    .map(([id]) => id)

  type PopularTrack = { id: string; name: string; slug: string; city: string | null; state: string | null; primary_color: string | null; driverCount: number }
  let popularTracks: PopularTrack[] = []
  if (topTrackIds.length > 0) {
    const { data: popTenantsRaw } = await admin
      .from('tenants')
      .select('id, name, slug, city, state, primary_color')
      .in('id', topTrackIds)
    popularTracks = (popTenantsRaw ?? []).map(t => ({
      id: t.id as string,
      name: t.name as string,
      slug: t.slug as string,
      city: t.city as string | null,
      state: t.state as string | null,
      primary_color: t.primary_color as string | null,
      driverCount: trackFavCount[t.id as string] ?? 0,
    })).sort((a, b) => b.driverCount - a.driverCount)
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">

      <PublicNavbar currentPage="home" />

      {/* ── Hero ── */}
      <section className="relative min-h-screen flex flex-col justify-center pt-14 overflow-hidden bg-[#1A1A1A]">
        <HeroBackground />

        <div className="relative z-10 max-w-5xl mx-auto px-5 py-24 text-center">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 text-[11px] font-black tracking-[0.18em] uppercase text-[#ff5a1f] mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ff5a1f] animate-pulse" />
            Dirt Oval Kart Racing
          </div>

          {/* Headline */}
          <h1 className="font-display uppercase text-5xl sm:text-6xl lg:text-8xl tracking-wide leading-[0.9] mb-6 text-white">
            Grassroots Racing
            <br />
            <span className="text-[#ff5a1f]">Lives Here.</span>
          </h1>

          {/* Sub */}
          <p className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Live results, points standings, and driver profiles for dirt oval kart tracks.
            Follow your track. Follow your driver. Never miss a lap.
          </p>

          {/* CTA */}
          <a
            href="#find-your-track"
            className="inline-flex items-center gap-3 bg-[#ff5a1f] text-black font-black px-8 py-4 rounded-xl hover:bg-[#ff5a1f]/90 transition-colors text-base"
          >
            Find Your Track
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 13.5L12 21m0 0l-7.5-7.5M12 21V3" />
            </svg>
          </a>
        </div>

        {/* Stats bar */}
        <div className="relative z-10 border-t border-white/[0.05] bg-black/30 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto px-5 py-6 grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
            {[
              { value: fmtNum(trackCount), label: 'Tracks' },
              { value: fmtNum(driverCount), label: 'Drivers' },
              { value: fmtNum(raceCount), label: 'Races Run' },
              { value: fmtNum(resultsCount), label: 'Results Posted' },
            ].map(stat => (
              <div key={stat.label}>
                <p className="text-3xl sm:text-4xl font-black text-white tabular-nums leading-none">{stat.value}</p>
                <p className="text-xs text-zinc-500 mt-1 font-medium">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Activity Feed ── */}
      <section className="py-16 px-5 bg-[#111111] border-y border-white/[0.05]">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-[11px] font-black text-[#ff5a1f] tracking-[0.18em] uppercase mb-1">Network Activity</p>
              <h2 className="text-2xl font-black text-white">Racing Never Stops</h2>
            </div>
            <a href="/feed" className="text-xs text-zinc-500 hover:text-[#ff5a1f] font-semibold transition-colors">
              Full Feed →
            </a>
          </div>
          <NetworkFeed
            initialActivities={activities}
            userId={fanUserId}
            followedTrackIds={followedTrackIds}
            followedDriverIds={followedDriverIds}
            showTabs={!!fanUserId}
          />
          {!fanUserId && (
            <div className="mt-6 flex items-center justify-center gap-4">
              <a href="/tracks" className="text-xs font-bold px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 hover:text-white transition-colors">
                Find a Track →
              </a>
              <a href="/drivers/join" className="text-xs font-bold px-4 py-2 rounded-lg bg-[#ff5a1f] text-black hover:bg-[#ff5a1f]/80 transition-colors">
                Build Your Driver Profile →
              </a>
            </div>
          )}
        </div>
      </section>

      {/* ── Search ── */}
      <section id="find-your-track" className="py-20 px-5 bg-[#111111] border-y border-white/[0.05]">
        <div className="max-w-2xl mx-auto">
          <p className="text-[11px] font-black text-[#ff5a1f] tracking-[0.18em] uppercase text-center mb-3">Search</p>
          <h2 className="text-3xl sm:text-4xl font-black text-white text-center mb-10">
            Find Your Track or Driver
          </h2>
          <HomeSearch />
        </div>
      </section>

      {/* ── Featured Tracks ── */}
      {featuredTracks.length > 0 && (
        <section className="py-20 px-5">
          <div className="max-w-7xl mx-auto">
            <p className="text-[11px] font-black text-[#ff5a1f] tracking-[0.18em] uppercase mb-3">Network</p>
            <h2 className="text-3xl font-black text-white mb-10">Tracks on Turn4</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {featuredTracks.map(track => (
                <a
                  key={track.id}
                  href={`/${track.slug}`}
                  className="group block bg-[#2D2D2D] border border-zinc-800 rounded-2xl p-6 hover:border-[#ff5a1f]/40 hover:shadow-[0_0_30px_rgba(34,197,94,0.07)] transition-all border-l-4"
                  style={{ borderLeftColor: '#ff5a1f' }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-black text-white text-lg leading-tight group-hover:text-[#ff5a1f] transition-colors">
                        {track.name}
                      </h3>
                      {(track.city || track.state) && (
                        <p className="text-sm text-zinc-500 mt-1">
                          {[track.city, track.state].filter(Boolean).join(', ')}
                        </p>
                      )}
                    </div>
                    <div className="w-8 h-8 rounded-lg bg-[#ff5a1f]/10 border border-[#ff5a1f]/20 flex items-center justify-center flex-shrink-0 ml-3">
                      <svg className="w-4 h-4 text-[#ff5a1f]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <circle cx="12" cy="12" r="3" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                      </svg>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-zinc-600 pt-4 border-t border-zinc-800">
                    <span>{track.driverCount > 0 ? `${track.driverCount} drivers` : 'Racing on Turn4'}</span>
                    {track.nextEvent ? (
                      <span className="text-[#ff5a1f] font-semibold">{fmtShortDate(track.nextEvent.date)}</span>
                    ) : (
                      <span className="group-hover:text-zinc-400 transition-colors">View Track →</span>
                    )}
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Recent Results ── */}
      {recentResults.length > 0 && (
        <section className="py-20 px-5 bg-[#111111] border-y border-white/[0.05]">
          <div className="max-w-7xl mx-auto">
            <p className="text-[11px] font-black text-[#ff5a1f] tracking-[0.18em] uppercase mb-3">Latest</p>
            <h2 className="text-3xl font-black text-white mb-10">Recent Results</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentResults.map(result => (
                <a
                  key={result.eventId}
                  href={result.trackSlug ? `/${result.trackSlug}` : '#'}
                  className="group block bg-[#2D2D2D] border border-zinc-800 rounded-2xl p-6 hover:border-zinc-600 transition-all"
                >
                  {/* Track + Date */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#ff5a1f]" />
                      <span className="text-xs font-bold text-[#ff5a1f] truncate max-w-[140px]">
                        {result.trackName}
                      </span>
                    </div>
                    <span className="text-xs text-zinc-600 flex-shrink-0">{fmtDate(result.eventDate)}</span>
                  </div>

                  {/* Event name */}
                  <h3 className="font-bold text-white mb-4 leading-snug">{result.eventName}</h3>

                  {/* Winner */}
                  {result.winner ? (
                    <div className="flex items-center gap-3 bg-zinc-900 rounded-xl px-4 py-3">
                      <span className="text-xs font-black text-yellow-400 mr-1">🏆</span>
                      <span
                        className="inline-flex items-center justify-center min-w-[2rem] px-1.5 py-0.5 rounded text-xs font-black border flex-shrink-0"
                        style={{
                          color: result.winner.carColor,
                          borderColor: `${result.winner.carColor}40`,
                          backgroundColor: `${result.winner.carColor}12`,
                        }}
                      >
                        {result.winner.carNumber}
                      </span>
                      <span className="text-sm font-semibold text-white truncate">{result.winner.name}</span>
                      <span className="ml-auto text-[9px] font-black text-[#ff5a1f] tracking-widest flex-shrink-0">WINNER</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 bg-zinc-900 rounded-xl px-4 py-3">
                      <span className="text-xs text-zinc-600">Results available at the track page</span>
                    </div>
                  )}

                  <div className="mt-3 text-xs text-zinc-600 group-hover:text-zinc-400 transition-colors text-right">
                    Full Results →
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Points Leaders ── */}
      {pointsCards.length > 0 && (
        <section className="py-20 px-5">
          <div className="max-w-7xl mx-auto">
            <p className="text-[11px] font-black text-[#ff5a1f] tracking-[0.18em] uppercase mb-3">Standings</p>
            <h2 className="text-3xl font-black text-white mb-10">Championship Leaders</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {pointsCards.map(card => (
                <div key={card.programId} className="bg-[#2D2D2D] border border-zinc-800 rounded-2xl overflow-hidden">
                  {/* Header */}
                  <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
                    <div>
                      <p className="font-black text-white text-sm">{card.trackName}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">{card.className}</p>
                    </div>
                    <a
                      href={`/${card.trackSlug}`}
                      className="text-[10px] font-bold text-[#ff5a1f] hover:text-green-400 transition-colors flex-shrink-0"
                    >
                      Full Standings →
                    </a>
                  </div>
                  {/* Top 3 */}
                  <div className="divide-y divide-zinc-800/60">
                    {card.top3.map((row, i) => (
                      <div key={row.position} className={`flex items-center gap-3 px-5 py-3.5 ${i === 0 ? 'bg-yellow-950/10' : ''}`}>
                        <span className={`text-base font-black w-5 tabular-nums flex-shrink-0 ${i === 0 ? 'text-yellow-400' : 'text-zinc-600'}`}>
                          {row.position}
                        </span>
                        <span
                          className="inline-flex items-center justify-center min-w-[2rem] px-1.5 py-0.5 rounded text-xs font-black border flex-shrink-0"
                          style={{
                            color: row.carColor,
                            borderColor: `${row.carColor}40`,
                            backgroundColor: `${row.carColor}12`,
                          }}
                        >
                          {row.carNumber}
                        </span>
                        <span className={`text-sm font-semibold flex-1 truncate ${i === 0 ? 'text-white' : 'text-zinc-300'}`}>
                          {row.driverName}
                        </span>
                        <span className={`text-sm font-black tabular-nums flex-shrink-0 ${i === 0 ? 'text-white' : 'text-zinc-500'}`}>
                          {row.points.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Driver Spotlight ── */}
      {driverSpotlight.length > 0 && (
        <section className="py-20 px-5 bg-[#111111] border-y border-white/[0.05]">
          <div className="max-w-7xl mx-auto">
            <p className="text-[11px] font-black text-[#ff5a1f] tracking-[0.18em] uppercase mb-3">Drivers</p>
            <h2 className="text-3xl font-black text-white mb-10">Drivers of Turn4</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {driverSpotlight.map(driver => {
                const href = driver.trackSlug
                  ? `/driver/${driver.id}`
                  : `/driver/${driver.id}`
                return (
                  <a
                    key={driver.id}
                    href={href}
                    className="group block bg-[#2D2D2D] border border-zinc-800 rounded-2xl overflow-hidden hover:border-[#ff5a1f]/40 hover:shadow-[0_0_20px_rgba(34,197,94,0.1)] transition-all hover:scale-[1.02]"
                  >
                    {/* Car number display */}
                    <div
                      className="h-28 flex items-center justify-center relative"
                      style={{ backgroundColor: `${driver.carColor}0A` }}
                    >
                      <div
                        className="text-5xl font-black tabular-nums"
                        style={{ color: driver.carColor }}
                      >
                        {driver.carNumber}
                      </div>
                      <div
                        className="absolute inset-0 opacity-5"
                        style={{ background: `radial-gradient(ellipse at center, ${driver.carColor}, transparent 70%)` }}
                      />
                    </div>
                    {/* Info */}
                    <div className="px-3 py-3 border-t border-zinc-800">
                      <p className="font-bold text-white text-sm leading-tight truncate">{driver.name}</p>
                      {driver.trackName && (
                        <p className="text-[11px] text-zinc-600 mt-1 truncate">{driver.trackName}</p>
                      )}
                      {driver.wins > 0 && (
                        <p className="text-[11px] text-yellow-500 mt-1">{driver.wins} {driver.wins === 1 ? 'win' : 'wins'}</p>
                      )}
                    </div>
                  </a>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── Most Popular Tracks ── */}
      {popularTracks.length > 0 && (
        <section className="py-20 px-5 bg-[#111111] border-y border-white/[0.05]">
          <div className="max-w-7xl mx-auto">
            <p className="text-[11px] font-black text-[#ff5a1f] tracking-[0.18em] uppercase mb-3">Community</p>
            <h2 className="text-3xl font-black text-white mb-10">Most Popular Tracks on Turn4</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {popularTracks.map((track, i) => (
                <a
                  key={track.id}
                  href={`/${track.slug}`}
                  className="group flex items-center gap-4 bg-[#2D2D2D] border border-zinc-800 rounded-2xl p-5 hover:border-zinc-600 transition-all"
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-xl flex-shrink-0 text-3xl tabular-nums"
                    style={{ color: i === 0 ? '#F5C518' : '#555' }}
                  >
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: track.primary_color ?? '#ff5a1f' }} />
                      <p className="font-black text-white truncate group-hover:text-[#ff5a1f] transition-colors">{track.name}</p>
                    </div>
                    {(track.city || track.state) && (
                      <p className="text-xs text-zinc-500">{[track.city, track.state].filter(Boolean).join(', ')}</p>
                    )}
                    <p className="text-xs text-zinc-600 mt-1">
                      <span className="font-bold text-zinc-400">{track.driverCount}</span> driver{track.driverCount !== 1 ? 's' : ''} call this home
                    </p>
                  </div>
                  <span className="text-xs text-zinc-600 group-hover:text-zinc-300 transition-colors flex-shrink-0">→</span>
                </a>
              ))}
            </div>
            <p className="text-center text-xs text-zinc-600 mt-8">
              Is your track not listed?{' '}
              <a href="/onboarding" className="text-[#ff5a1f] font-semibold hover:text-white transition-colors">
                Get your track on Turn4 →
              </a>
            </p>
          </div>
        </section>
      )}

      {/* ── For Fans ── */}
      <section className="py-20 px-5">
        <div className="max-w-4xl mx-auto">
          <p className="text-[11px] font-black text-[#ff5a1f] tracking-[0.18em] uppercase text-center mb-3">For Fans</p>
          <h2 className="text-3xl sm:text-4xl font-black text-white text-center mb-16">Never Miss a Lap</h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {[
              {
                icon: (
                  <svg className="w-6 h-6 text-[#ff5a1f]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                  </svg>
                ),
                title: 'Follow Live',
                body: 'Pull up live results on your phone while standing in the grandstands. Updated lap by lap.',
              },
              {
                icon: (
                  <svg className="w-6 h-6 text-[#ff5a1f]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                  </svg>
                ),
                title: 'Track Your Driver',
                body: "Search any driver's name and see where they stand in points, their wins, and full results history.",
              },
              {
                icon: (
                  <svg className="w-6 h-6 text-[#ff5a1f]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ),
                title: 'Results Instantly',
                body: 'Results post the moment the race goes official. No waiting, no wondering.',
              },
            ].map(item => (
              <div key={item.title} className="text-center">
                <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto mb-5">
                  {item.icon}
                </div>
                <h3 className="text-lg font-black text-white mb-3">{item.title}</h3>
                <p className="text-sm text-zinc-500 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-white/[0.05] py-12 px-5">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-8">
            <div className="text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start mb-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://boycaubsdmyptpitutkg.supabase.co/storage/v1/object/public/Brand/turn4-logo.png"
                  alt="Turn4"
                  className="h-8 w-auto"
                />
              </div>
              <p className="text-sm text-zinc-600 italic">Racing Never Stops</p>
            </div>
            <nav className="flex items-center gap-5 text-sm text-zinc-600">
              <a href="/tracks" className="hover:text-zinc-300 transition-colors">Tracks</a>
              <span className="text-zinc-800">|</span>
              <a href="/drivers" className="hover:text-zinc-300 transition-colors">Drivers</a>
              <span className="text-zinc-800">|</span>
              <a href="/results" className="hover:text-zinc-300 transition-colors">Results</a>
              <span className="text-zinc-800">|</span>
              <a href="/login" className="hover:text-zinc-300 transition-colors">Sign In</a>
            </nav>
          </div>
          <div className="border-t border-zinc-900 pt-6 text-center">
            <p className="text-xs text-zinc-700">© 2026 Turn4</p>
          </div>
        </div>
      </footer>

    </div>
  )
}
