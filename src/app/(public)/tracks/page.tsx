import { createAdminClient, createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import TracksSearch from './tracks-search'
import { PublicNavbar } from '@/components/nav/public-navbar'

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
  const clientSupabase = await createClient()
  const { data: { user } } = await clientSupabase.auth.getUser()
  const supabase = createAdminClient()

  const { data: tracks } = await supabase
    .from('tenants')
    .select('id, name, slug, city, state, primary_color, surface, shape, website, description')
    .eq('is_active', true)
    .order('name')

  const trackIds = (tracks ?? []).map(t => t.id as string)

  const [driverCountsRes, nextEventsRes, followCountsRes, userFollowsRes] = await Promise.all([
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
    // Follower counts for all tracks
    trackIds.length > 0
      ? supabase
          .from('follows')
          .select('followable_id')
          .eq('followable_type', 'track')
          .in('followable_id', trackIds)
      : Promise.resolve({ data: [] as { followable_id: string }[] }),
    // Current user's followed tracks
    user && trackIds.length > 0
      ? supabase
          .from('follows')
          .select('followable_id')
          .eq('follower_user_id', user.id)
          .eq('followable_type', 'track')
          .in('followable_id', trackIds)
      : Promise.resolve({ data: [] as { followable_id: string }[] }),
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

  const followerCountByTrack: Record<string, number> = {}
  for (const f of followCountsRes.data ?? []) {
    const tid = f.followable_id as string
    followerCountByTrack[tid] = (followerCountByTrack[tid] ?? 0) + 1
  }

  const followedTrackIds = new Set((userFollowsRes.data ?? []).map(f => f.followable_id as string))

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
    followerCount: followerCountByTrack[t.id as string] ?? 0,
    isFollowing: followedTrackIds.has(t.id as string),
  }))

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">
      <PublicNavbar currentPage="tracks" />

      <main className="max-w-7xl mx-auto px-5 py-12">
        <div className="mb-10">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2">Network</p>
          <h1 className="text-4xl font-black text-white mb-3">
            Tracks on Turn4
          </h1>
          <p className="text-zinc-500 text-sm">
            {tracksWithData.length} {tracksWithData.length === 1 ? 'track' : 'tracks'} — live results, standings, and driver profiles
          </p>
          <p className="text-[11px] text-zinc-700 mt-2">
            {"Don't see your track? "}
            <a href="/for-tracks" className="hover:text-zinc-500 transition-colors underline underline-offset-2">
              Get them online → turn4.live/for-tracks
            </a>
          </p>
        </div>

        <TracksSearch tracks={tracksWithData} surfaceLabel={SURFACE_LABEL} shapeLabel={SHAPE_LABEL} userId={user?.id ?? null} />
      </main>

      <footer className="border-t border-white/[0.05] py-8 px-5 text-center mt-12">
        <a href="/" className="text-[11px] text-zinc-700 hover:text-zinc-400 transition-colors">
          Powered by <span className="font-bold text-[#E8651A]">Turn4</span>
        </a>
      </footer>
    </div>
  )
}
