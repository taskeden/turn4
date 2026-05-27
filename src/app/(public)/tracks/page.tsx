import { createAdminClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import TracksSearch from './tracks-search'

export const metadata: Metadata = {
  title: 'Tracks — Turn4',
  description: 'Browse every kart track on the Turn4 network. Find your local track, upcoming events, and driver standings.',
}

export const revalidate = 60

const SURFACE_LABEL: Record<string, string> = {
  dirt: 'Dirt',
  asphalt: 'Asphalt',
  concrete: 'Concrete',
}

const SHAPE_LABEL: Record<string, string> = {
  oval: 'Oval',
  road_course: 'Road Course',
  figure_8: 'Figure 8',
}

export default async function TracksPage() {
  const supabase = createAdminClient()

  const { data: tracks } = await supabase
    .from('tenants')
    .select('id, name, slug, city, state, primary_color, surface, shape, website, description')
    .eq('is_active', true)
    .order('name')

  const trackIds = (tracks ?? []).map(t => t.id as string)

  const [driverCountsRes, nextEventsRes] = await Promise.all([
    trackIds.length > 0
      ? supabase
          .from('driver_track_history')
          .select('tenant_id, driver_id')
          .in('tenant_id', trackIds)
      : Promise.resolve({ data: [] as { tenant_id: string; driver_id: string }[] }),
    trackIds.length > 0
      ? supabase
          .from('events')
          .select('tenant_id, name, event_date')
          .in('tenant_id', trackIds)
          .gte('event_date', new Date().toISOString().slice(0, 10))
          .neq('status', 'cancelled')
          .order('event_date', { ascending: true })
      : Promise.resolve({ data: [] as { tenant_id: string; name: string; event_date: string }[] }),
  ])

  const driversByTrack: Record<string, Set<string>> = {}
  for (const row of driverCountsRes.data ?? []) {
    const tid = row.tenant_id as string
    const did = row.driver_id as string
    if (!driversByTrack[tid]) driversByTrack[tid] = new Set()
    driversByTrack[tid].add(did)
  }

  const nextEventByTrack: Record<string, { name: string; date: string }> = {}
  for (const ev of nextEventsRes.data ?? []) {
    const tid = ev.tenant_id as string
    if (!nextEventByTrack[tid]) {
      nextEventByTrack[tid] = { name: ev.name as string, date: ev.event_date as string }
    }
  }

  const tracksWithData = (tracks ?? []).map(t => ({
    id: t.id as string,
    name: t.name as string,
    slug: t.slug as string,
    city: t.city as string | null,
    state: t.state as string | null,
    color: (t.primary_color as string | null) ?? '#E8651A',
    surface: t.surface as string | null,
    shape: t.shape as string | null,
    website: t.website as string | null,
    description: t.description as string | null,
    driverCount: driversByTrack[t.id as string]?.size ?? 0,
    nextEvent: nextEventByTrack[t.id as string] ?? null,
  }))

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">
      <header className="border-b border-white/[0.05] bg-[#1A1A1A]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-5 h-14 flex items-center justify-between gap-6">
          <a href="/" className="flex items-center gap-2 flex-shrink-0">
            <div className="w-7 h-7 rounded-lg bg-[#E8651A] flex items-center justify-center">
              <span className="text-black font-black text-[11px] tracking-tight">T4</span>
            </div>
            <span className="font-black text-white tracking-tight text-sm">TURN4</span>
          </a>
          <nav className="hidden sm:flex items-center gap-6 text-sm text-zinc-500">
            <a href="/tracks" className="text-white font-semibold transition-colors">Tracks</a>
            <a href="/drivers" className="hover:text-white transition-colors">Drivers</a>
            <a href="/results" className="hover:text-white transition-colors">Results</a>
          </nav>
          <a
            href="/login"
            className="text-xs font-bold text-zinc-400 hover:text-white border border-zinc-700 hover:border-zinc-500 px-4 py-1.5 rounded-lg transition-colors flex-shrink-0"
          >
            Sign In
          </a>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 py-12">
        <div className="mb-10">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2">Network</p>
          <h1 className="text-4xl font-black text-white mb-3">
            Tracks on Turn4
          </h1>
          <p className="text-zinc-500 text-sm">
            {tracksWithData.length} {tracksWithData.length === 1 ? 'track' : 'tracks'} — live results, standings, and driver profiles
          </p>
        </div>

        <TracksSearch tracks={tracksWithData} surfaceLabel={SURFACE_LABEL} shapeLabel={SHAPE_LABEL} />
      </main>

      <footer className="border-t border-white/[0.05] py-8 px-5 text-center mt-12">
        <a href="/" className="text-[11px] text-zinc-700 hover:text-zinc-400 transition-colors">
          Powered by <span className="font-bold text-[#E8651A]">Turn4</span>
        </a>
      </footer>
    </div>
  )
}
