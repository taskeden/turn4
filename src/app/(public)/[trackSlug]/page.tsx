import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import NavSearch from '@/components/public/nav-search'

export const revalidate = 30

export async function generateMetadata({
  params,
}: {
  params: Promise<{ trackSlug: string }>
}): Promise<Metadata> {
  const { trackSlug } = await params
  const admin = createAdminClient()
  const { data: tenant } = await admin
    .from('tenants')
    .select('id, name, city, state')
    .eq('slug', trackSlug)
    .single()
  const title = tenant
    ? `${tenant.name}${tenant.city ? ` — ${tenant.city}, ${tenant.state ?? ''}` : ''} | Turn4`
    : 'Track — Turn4'
  const description = `Live race results, standings, and schedule for ${tenant?.name ?? 'this track'}. Powered by Turn4.`
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://turn4.live'
  const ogImage = tenant ? `${siteUrl}/api/og/track/${tenant.id}` : null
  return {
    title,
    description,
    ...(ogImage && {
      openGraph: {
        title,
        description,
        images: [{ url: ogImage, width: 1200, height: 630 }],
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [ogImage],
      },
    }),
  }
}

function fmtLap(ms: number) {
  const secs = ms / 1000
  const m = Math.floor(secs / 60)
  const s = (secs % 60).toFixed(3)
  return m > 0 ? `${m}:${s.padStart(6, '0')}` : `${s}s`
}

function fmtDate(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  })
}
function fmtShort(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
function msUntil(d: string) {
  return new Date(`${d}T12:00:00`).getTime() - Date.now()
}
function countdown(ms: number) {
  if (ms <= 0) return null
  const days = Math.floor(ms / 86400000)
  const hours = Math.floor((ms % 86400000) / 3600000)
  if (days > 0) return `${days}d ${hours}h`
  const mins = Math.floor((ms % 3600000) / 60000)
  return `${hours}h ${mins}m`
}

export default async function PublicTrackPage({
  params,
}: {
  params: Promise<{ trackSlug: string }>
}) {
  const { trackSlug } = await params
  const admin = createAdminClient()

  const { data: tenant } = await admin
    .from('tenants')
    .select('id, name, city, state, slug, is_active, primary_color, website, description')
    .eq('slug', trackSlug)
    .eq('is_active', true)
    .single()

  if (!tenant) notFound()

  const tenantId = tenant.id as string
  const today = new Date().toISOString().slice(0, 10)
  const yearStart = `${new Date().getFullYear()}-01-01`
  const color = (tenant.primary_color as string | null) ?? '#E8651A'

  // Fetch tenant_config for social links
  const { data: tenantConfigRow } = await admin
    .from('tenant_config')
    .select('config')
    .eq('tenant_id', tenantId)
    .maybeSingle()
  const tenantConfig = (tenantConfigRow?.config as Record<string, unknown>) ?? {}
  const social = (tenantConfig.social as { facebook?: string | null; instagram?: string | null; youtube?: string | null } | null) ?? null

  const [
    liveEventRes,
    upcomingRes,
    recentRes,
    classesRes,
    seriesRes,
    driverHistoryRes,
    statsDriversRes,
    statsRacesRes,
    trackRecordsRes,
  ] = await Promise.all([
    admin.from('events').select('id, name, event_date').eq('tenant_id', tenantId).eq('status', 'in_progress').maybeSingle(),
    admin.from('events').select('id, name, slug, event_date, status').eq('tenant_id', tenantId).eq('is_public', true).gte('event_date', today).neq('status', 'completed').neq('status', 'cancelled').order('event_date', { ascending: true }).limit(4),
    admin.from('events').select('id, name, event_date').eq('tenant_id', tenantId).eq('status', 'completed').gte('event_date', yearStart).order('event_date', { ascending: false }).limit(3),
    admin.from('classes').select('id, name, sort_order').eq('tenant_id', tenantId).eq('status', 'active').order('sort_order'),
    admin.from('series').select('id, name, year, points_programs(id, classes(name, sort_order), points_standings(id, position, points_total, wins, driver_id))').eq('tenant_id', tenantId).eq('is_active', true).order('year', { ascending: false }).limit(1),
    admin.from('driver_track_history').select('driver_id').eq('tenant_id', tenantId),
    admin.from('driver_track_history').select('*', { count: 'exact', head: true }).eq('tenant_id', tenantId),
    admin.from('events').select('*', { count: 'exact', head: true }).eq('tenant_id', tenantId).eq('status', 'completed').gte('event_date', yearStart),
    admin.from('results').select('best_lap, driver_id, event_class_id, event_classes(class_id, classes(id, name))').eq('tenant_id', tenantId).eq('is_official', true).not('best_lap', 'is', null).order('best_lap', { ascending: true }).limit(200),
  ])

  const liveEvent = liveEventRes.data
  const upcomingEvents = upcomingRes.data ?? []
  const recentEvents = recentRes.data ?? []
  const classes = classesRes.data ?? []
  const driverCount = statsDriversRes.count ?? 0
  const raceCount = statsRacesRes.count ?? 0

  // Points programs — grab first series
  type StandingRow = { id: string; position: number | null; points_total: number | null; wins: number | null; driver_id: string }
  type Program = { id: string; classes: { name: string; sort_order: number } | null; points_standings: StandingRow[] }
  const series = (seriesRes.data ?? []) as unknown as { id: string; name: string; year: number; points_programs: Program[] }[]
  const programs = series[0]?.points_programs ?? []

  // Enrich standings with driver + car
  const allDriverIds = new Set<string>()
  for (const prog of programs) {
    for (const s of prog.points_standings ?? []) {
      if (s.driver_id) allDriverIds.add(s.driver_id)
    }
  }

  // Driver roster
  const rosterDriverIds = (driverHistoryRes.data ?? []).map(h => h.driver_id as string).filter(Boolean)
  const allIds = [...new Set([...allDriverIds, ...rosterDriverIds])]

  const [driversRes, carsRes] = allIds.length > 0
    ? await Promise.all([
        admin.from('drivers').select('id, first_name, last_name').in('id', allIds),
        admin.from('cars').select('driver_id, car_number, color').in('driver_id', allIds).eq('is_primary', true),
      ])
    : [{ data: [] }, { data: [] }]

  const driverNameMap: Record<string, string> = {}
  for (const d of driversRes.data ?? []) {
    driverNameMap[d.id as string] = `${d.first_name} ${d.last_name}`
  }
  const carMap: Record<string, { number: string; color: string }> = {}
  for (const c of carsRes.data ?? []) {
    carMap[c.driver_id as string] = { number: c.car_number as string, color: (c.color as string) ?? color }
  }

  // Recent results — get feature winners
  const recentEventIds = recentEvents.map(e => e.id as string)
  let winnerByEvent: Record<string, { name: string; carNumber: string; carColor: string }> = {}
  if (recentEventIds.length > 0) {
    const { data: featureRaces } = await admin.from('races').select('id, event_id').in('event_id', recentEventIds).eq('race_type', 'feature').eq('race_status', 'completed')
    const featureRaceIds = (featureRaces ?? []).map(r => r.id as string)
    const raceByEvent: Record<string, string> = {}
    for (const r of featureRaces ?? []) raceByEvent[r.event_id as string] = r.id as string

    if (featureRaceIds.length > 0) {
      const { data: winners } = await admin.from('results').select('race_id, driver_id').eq('finishing_position', 1).in('race_id', featureRaceIds)
      for (const w of winners ?? []) {
        const raceId = w.race_id as string
        const driverId = w.driver_id as string
        const eventId = Object.keys(raceByEvent).find(k => raceByEvent[k] === raceId)
        if (eventId) {
          winnerByEvent[eventId] = {
            name: driverNameMap[driverId] ?? 'Unknown',
            carNumber: carMap[driverId]?.number ?? '?',
            carColor: carMap[driverId]?.color ?? color,
          }
        }
      }
    }
  }

  // Live race lineup
  let liveRace: { type: string; lap: number; total: number; entries: { pos: number; name: string; car: string | null }[] } | null = null
  if (liveEvent) {
    const { data: races } = await admin.from('races').select('id, race_type, laps_completed, scheduled_laps, lineups(starting_position, car_number, drivers(first_name, last_name))').eq('event_id', liveEvent.id).eq('race_status', 'in_progress').order('created_at', { ascending: false }).limit(1)
    const race = races?.[0]
    if (race) {
      liveRace = {
        type: race.race_type === 'feature' ? 'Feature' : race.race_type === 'heat' ? 'Heat Race' : (race.race_type as string),
        lap: (race.laps_completed as number) ?? 0,
        total: (race.scheduled_laps as number) ?? 0,
        entries: ((race.lineups ?? []) as unknown as { starting_position: number; car_number: string | null; drivers: { first_name: string; last_name: string } | null }[])
          .sort((a, b) => a.starting_position - b.starting_position)
          .map(l => ({
            pos: l.starting_position,
            name: l.drivers ? `${l.drivers.first_name} ${l.drivers.last_name}` : 'Unknown',
            car: l.car_number,
          })),
      }
    }
  }

  const nextEvent = upcomingEvents[0]
  const nextCountdown = nextEvent ? countdown(msUntil(nextEvent.event_date as string)) : null

  const rosterDrivers = rosterDriverIds.slice(0, 24).map(did => ({
    id: did,
    name: driverNameMap[did] ?? 'Unknown',
    carNumber: carMap[did]?.number ?? '?',
    carColor: carMap[did]?.color ?? color,
  }))

  // Track records — best lap per class (lowest best_lap wins)
  type RecordRow = { best_lap: number | null; driver_id: string; event_class_id: string; event_classes: { class_id: string; classes: { id: string; name: string } | null } | null }
  const seenClassIds = new Set<string>()
  const trackRecords: { className: string; driverName: string; driverId: string; lapMs: number }[] = []
  for (const r of ((trackRecordsRes.data ?? []) as unknown as RecordRow[])) {
    if (!r.best_lap) continue
    const ec = r.event_classes
    const cls = ec?.classes
    if (!cls?.id || seenClassIds.has(cls.id)) continue
    seenClassIds.add(cls.id)
    trackRecords.push({
      className: cls.name,
      driverName: driverNameMap[r.driver_id] ?? 'Unknown',
      driverId: r.driver_id,
      lapMs: r.best_lap,
    })
  }

  // First active program for standings
  const primaryProgram = programs.sort((a, b) => (a.classes?.sort_order ?? 99) - (b.classes?.sort_order ?? 99))[0]
  const standings = [...(primaryProgram?.points_standings ?? [])]
    .filter(s => s.position != null)
    .sort((a, b) => (a.position ?? 99) - (b.position ?? 99))
    .slice(0, 10)
    .map(s => ({
      position: s.position ?? 0,
      driverName: driverNameMap[s.driver_id] ?? 'Unknown',
      carNumber: carMap[s.driver_id]?.number ?? '?',
      carColor: carMap[s.driver_id]?.color ?? color,
      points: s.points_total ?? 0,
      wins: s.wins ?? 0,
    }))

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">

      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#1A1A1A]/95 backdrop-blur-md border-b border-white/[0.06]" style={{ borderBottomColor: `${color}20` }}>
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }} />
                <h1 className="text-base font-black text-white truncate">{tenant.name as string}</h1>
              </div>
              {(tenant.city || tenant.state) && (
                <p className="text-xs text-zinc-500">
                  {[tenant.city, tenant.state].filter(Boolean).join(', ')}
                </p>
              )}
            </div>
            <nav className="flex items-center gap-2 text-xs text-zinc-500 flex-shrink-0">
              {liveEvent && (
                <a href={`/${trackSlug}/live`} className="flex items-center gap-1 font-bold px-2 py-1 rounded-full animate-pulse" style={{ color, background: `${color}15` }}>
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
                  LIVE
                </a>
              )}
              {social?.facebook && (
                <a href={social.facebook} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" aria-label="Facebook">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                </a>
              )}
              {social?.instagram && (
                <a href={social.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" aria-label="Instagram">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" /></svg>
                </a>
              )}
              {social?.youtube && (
                <a href={social.youtube} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" aria-label="YouTube">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" /></svg>
                </a>
              )}
              <a href={`/${trackSlug}/standings`} className="hover:text-white transition-colors hidden sm:inline">Standings</a>
              <a href="/" className="hover:text-white transition-colors hidden sm:inline">Turn4</a>
              <NavSearch />
            </nav>
          </div>
          {nextEvent && nextCountdown && (
            <div className="mt-2 text-[11px] text-zinc-500">
              Next Race: <span className="font-semibold text-zinc-300">{nextEvent.name as string}</span>
              <span className="ml-2 font-bold" style={{ color }}>{nextCountdown} away</span>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-5 space-y-5">

        {/* LIVE NOW */}
        {liveEvent && (
          <div className="rounded-2xl p-5 border" style={{ background: 'rgba(234,179,8,0.05)', borderColor: 'rgba(234,179,8,0.25)' }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
              <span className="text-xs font-black text-yellow-400 uppercase tracking-widest">Live Now</span>
              <a href={`/${trackSlug}/live`} className="ml-auto text-xs font-bold text-yellow-400 hover:text-yellow-300 border border-yellow-900/50 px-2.5 py-1 rounded-full">
                Open Live →
              </a>
            </div>
            <h2 className="text-base font-black text-white mb-2">{liveEvent.name as string}</h2>
            {liveRace && (
              <>
                <div className="flex items-center gap-3 mb-3 text-sm">
                  <span className="font-bold text-yellow-400">{liveRace.type}</span>
                  {liveRace.total > 0 && (
                    <span className="text-zinc-400">Lap <span className="font-bold text-white">{liveRace.lap}</span> / {liveRace.total}</span>
                  )}
                </div>
                <div className="space-y-1.5">
                  {liveRace.entries.slice(0, 8).map(entry => (
                    <div key={entry.pos} className="flex items-center gap-3">
                      <span className={`text-base font-black w-6 text-right flex-shrink-0 tabular-nums ${entry.pos === 1 ? 'text-yellow-400' : entry.pos <= 3 ? 'text-white' : 'text-zinc-500'}`}>{entry.pos}</span>
                      <span className={`text-sm font-semibold ${entry.pos <= 3 ? 'text-white' : 'text-zinc-400'}`}>{entry.name}</span>
                      {entry.car && <span className="ml-auto text-xs font-mono text-zinc-600">#{entry.car}</span>}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* NEXT EVENT */}
        {nextEvent && (
          <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-white/[0.06] flex items-center justify-between">
              <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Next Race Night</span>
              {nextCountdown && <span className="text-xs font-bold" style={{ color }}>{nextCountdown} away</span>}
            </div>
            <div className="px-4 py-4">
              <p className="font-black text-white text-lg mb-1">{nextEvent.name as string}</p>
              <p className="text-sm text-zinc-400">{fmtDate(nextEvent.event_date as string)}</p>
              {classes.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {classes.slice(0, 6).map(cls => (
                    <span key={cls.id as string} className="text-xs font-bold px-3 py-1 rounded-full border" style={{ color, borderColor: `${color}30`, background: `${color}10` }}>
                      {cls.name as string}
                    </span>
                  ))}
                </div>
              )}
              {nextEvent.slug && (
                <a
                  href={`/${trackSlug}/register/${nextEvent.slug as string}`}
                  className="inline-flex items-center gap-2 mt-4 text-sm font-black px-5 py-2.5 rounded-xl transition-colors"
                  style={{ background: color, color: '#000' }}
                >
                  Register Now →
                </a>
              )}
            </div>
          </div>
        )}

        {/* RECENT RESULTS */}
        {recentEvents.length > 0 && (
          <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.06]">
              <h2 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Recent Results</h2>
            </div>
            <div className="divide-y divide-white/[0.04]">
              {recentEvents.map(ev => {
                const winner = winnerByEvent[ev.id as string]
                return (
                  <a key={ev.id as string} href={`/${trackSlug}/results/${ev.id}`} className="flex items-center px-4 py-3.5 gap-3 hover:bg-white/[0.02] transition-colors group">
                    <div className="text-center w-8 flex-shrink-0">
                      <div className="text-[9px] font-bold text-zinc-700 uppercase">{new Date(`${ev.event_date}T12:00:00`).toLocaleDateString('en-US', { month: 'short' })}</div>
                      <div className="text-xl font-black text-white leading-tight">{new Date(`${ev.event_date}T12:00:00`).getDate()}</div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{ev.name as string}</p>
                      {winner && (
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-yellow-500">🏆</span>
                          <span className="inline-flex items-center justify-center min-w-[1.75rem] px-1 rounded text-[10px] font-black border" style={{ color: winner.carColor, borderColor: `${winner.carColor}40`, background: `${winner.carColor}12` }}>{winner.carNumber}</span>
                          <span className="text-xs text-zinc-400">{winner.name}</span>
                        </div>
                      )}
                    </div>
                    <span className="text-xs font-bold flex-shrink-0 group-hover:text-white transition-colors" style={{ color }}>Results →</span>
                  </a>
                )
              })}
            </div>
          </div>
        )}

        {/* POINTS STANDINGS */}
        {standings.length > 0 && (
          <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between">
              <div>
                <h2 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Championship Standings</h2>
                {primaryProgram?.classes?.name && (
                  <p className="text-xs text-zinc-400 mt-0.5">{primaryProgram.classes.name}</p>
                )}
              </div>
              <a href={`/${trackSlug}/standings`} className="text-[10px] font-black uppercase tracking-widest transition-colors hover:text-white" style={{ color }}>Full →</a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/[0.04]">
                    <th className="text-left px-4 py-2 text-[10px] font-bold text-zinc-600 uppercase tracking-wider w-10">Pos</th>
                    <th className="text-left px-2 py-2 text-[10px] font-bold text-zinc-600 uppercase tracking-wider w-14">No.</th>
                    <th className="text-left px-2 py-2 text-[10px] font-bold text-zinc-600 uppercase tracking-wider">Driver</th>
                    <th className="text-right px-2 py-2 text-[10px] font-bold text-zinc-600 uppercase tracking-wider hidden sm:table-cell w-12">W</th>
                    <th className="text-right px-4 py-2 text-[10px] font-bold text-zinc-600 uppercase tracking-wider w-16">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((row, i) => (
                    <tr key={row.position} className={`border-b border-white/[0.03] ${i === 0 ? 'bg-yellow-950/10' : i % 2 !== 0 ? 'bg-white/[0.01]' : ''}`}>
                      <td className="px-4 py-3">
                        <span className={`font-black text-base tabular-nums ${i === 0 ? 'text-yellow-400' : 'text-zinc-500'}`}>{row.position}</span>
                      </td>
                      <td className="px-2 py-3">
                        <span className="inline-flex items-center justify-center min-w-[2rem] px-1.5 py-0.5 rounded text-xs font-black border" style={{ color: row.carColor, borderColor: `${row.carColor}40`, background: `${row.carColor}12` }}>
                          {row.carNumber}
                        </span>
                      </td>
                      <td className="px-2 py-3 font-semibold text-zinc-200">{row.driverName}</td>
                      <td className="px-2 py-3 text-right tabular-nums hidden sm:table-cell">
                        <span className={row.wins > 0 ? 'text-yellow-400 font-bold' : 'text-zinc-600'}>{row.wins}</span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-black">{(row.points).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* UPCOMING SCHEDULE */}
        {upcomingEvents.length > 0 && (
          <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.06]">
              <h2 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Upcoming</h2>
            </div>
            <div className="divide-y divide-white/[0.03]">
              {upcomingEvents.map(ev => {
                const isOpen = (ev.status as string) === 'open' || (ev.status as string) === 'registration_open'
                return (
                  <div key={ev.id as string} className="flex items-center px-4 py-3 gap-3">
                    <div className="text-center w-9 flex-shrink-0">
                      <div className="text-[9px] font-bold text-zinc-700 uppercase">{new Date(`${ev.event_date}T12:00:00`).toLocaleDateString('en-US', { month: 'short' })}</div>
                      <div className="text-xl font-black text-white leading-tight">{new Date(`${ev.event_date}T12:00:00`).getDate()}</div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{ev.name as string}</p>
                    </div>
                    {isOpen && ev.slug ? (
                      <a
                        href={`/${trackSlug}/register/${ev.slug as string}`}
                        className="text-[10px] font-black px-2.5 py-1 rounded flex-shrink-0 transition-colors"
                        style={{ background: `${color}18`, color, borderWidth: 1, borderStyle: 'solid', borderColor: `${color}30` }}
                      >
                        Register →
                      </a>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wide flex-shrink-0 bg-zinc-800 text-zinc-500">
                        Upcoming
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* TRACK RECORDS */}
        {trackRecords.length > 0 && (
          <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.06]">
              <h2 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Track Records</h2>
            </div>
            <div className="divide-y divide-white/[0.04]">
              {trackRecords.map(rec => (
                <div key={rec.className} className="flex items-center px-4 py-3 gap-3">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full border flex-shrink-0" style={{ color, borderColor: `${color}30`, background: `${color}10` }}>
                    {rec.className}
                  </span>
                  <a href={`/drivers/${rec.driverId}`} className="flex-1 text-sm font-semibold text-zinc-200 hover:text-white transition-colors truncate">
                    {rec.driverName}
                  </a>
                  <span className="font-black tabular-nums text-sm" style={{ color }}>{fmtLap(rec.lapMs)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DRIVER ROSTER */}
        {rosterDrivers.length > 0 && (
          <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.06]">
              <h2 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Driver Roster</h2>
            </div>
            <div className="p-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {rosterDrivers.map(d => (
                <a
                  key={d.id}
                  href={`/drivers/${d.id}`}
                  className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-zinc-800 transition-colors group text-center"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black border"
                    style={{ color: d.carColor, borderColor: `${d.carColor}40`, background: `${d.carColor}12` }}
                  >
                    {d.carNumber}
                  </div>
                  <span className="text-[11px] text-zinc-400 group-hover:text-zinc-200 transition-colors leading-tight truncate w-full">{d.name}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* About the Track */}
        {(tenant.description || tenantConfig.track_length_desc || tenantConfig.race_director) && (
          <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl p-5">
            <h2 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3">About</h2>
            {tenant.description && (
              <p className="text-sm text-zinc-300 leading-relaxed mb-3">{tenant.description as string}</p>
            )}
            <div className="flex flex-wrap gap-4 text-xs text-zinc-500">
              {tenantConfig.track_length_desc && (
                <span className="flex items-center gap-1.5">
                  <span style={{ color }}>▬</span>
                  {tenantConfig.track_length_desc as string} • Dirt Oval
                </span>
              )}
              {tenantConfig.race_director && (
                <span className="flex items-center gap-1.5">
                  <span style={{ color }}>👤</span>
                  Race Director: {tenantConfig.race_director as string}
                </span>
              )}
              {(tenant.city || tenant.state) && (
                <span className="flex items-center gap-1.5">
                  <span style={{ color }}>📍</span>
                  {[tenant.city, tenant.state].filter(Boolean).join(', ')}
                </span>
              )}
              {tenant.website && (
                <a href={tenant.website as string} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" style={{ color }}>
                  Website →
                </a>
              )}
            </div>
          </div>
        )}

        {/* Empty state for brand new tracks */}
        {!liveEvent && upcomingEvents.length === 0 && recentEvents.length === 0 && (
          <div className="space-y-4">
            <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl p-6 text-center">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
                <svg className="w-7 h-7" style={{ color }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                </svg>
              </div>
              <h2 className="text-lg font-black text-white mb-2">First Event Being Set Up</h2>
              <p className="text-sm text-zinc-400 mb-1">{tenant.name as string} is getting ready for race season.</p>
              <p className="text-xs text-zinc-600">Check back soon for live results and standings.</p>
              {tenant.website && (
                <a href={tenant.website as string} target="_blank" rel="noopener noreferrer" className="inline-block mt-4 text-xs font-bold px-4 py-2 rounded-full border transition-colors" style={{ color, borderColor: `${color}40` }}>
                  Visit Website →
                </a>
              )}
            </div>
            {classes.length > 0 && (
              <div className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl p-5">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3">Classes</p>
                <div className="flex flex-wrap gap-2">
                  {classes.map(cls => (
                    <span key={cls.id as string} className="text-xs font-bold px-3 py-1.5 rounded-full border" style={{ color, borderColor: `${color}30`, background: `${color}10` }}>
                      {cls.name as string}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.05] mt-8 py-6 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <a href="/" className="text-[11px] text-zinc-700 hover:text-zinc-400 transition-colors">
            Powered by <span className="font-bold text-[#E8651A]">Turn4</span>
          </a>
          <p className="text-[11px] text-zinc-700 italic">Racing Never Stops</p>
        </div>
      </footer>
    </div>
  )
}
