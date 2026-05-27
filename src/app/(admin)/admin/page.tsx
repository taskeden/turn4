import { createAdminClient } from '@/lib/supabase/server'

export default async function AdminOverviewPage() {
  const admin = createAdminClient()

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

  const [
    { count: tracksCount },
    { count: driversCount },
    { count: racesCount },
    { count: resultsCount },
    { count: newTracksMonth },
    { count: newDriversMonth },
    { count: newEventsMonth },
    { data: recentEvents },
    { data: recentDrivers },
    { data: recentTracks },
  ] = await Promise.all([
    admin.from('tenants').select('*', { count: 'exact', head: true }).eq('is_active', true),
    admin.from('drivers').select('*', { count: 'exact', head: true }).eq('is_active', true),
    admin.from('events').select('*', { count: 'exact', head: true }).eq('status', 'complete'),
    admin.from('results').select('*', { count: 'exact', head: true }),
    admin.from('tenants').select('*', { count: 'exact', head: true }).gte('created_at', thirtyDaysAgo),
    admin.from('drivers').select('*', { count: 'exact', head: true }).gte('created_at', thirtyDaysAgo),
    admin.from('events').select('*', { count: 'exact', head: true }).gte('created_at', thirtyDaysAgo),
    admin
      .from('events')
      .select('id, name, event_date, status, tenant_id, tenants(name, slug, primary_color)')
      .eq('status', 'complete')
      .order('event_date', { ascending: false })
      .limit(5),
    admin
      .from('drivers')
      .select('id, first_name, last_name, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    admin
      .from('tenants')
      .select('id, name, slug, city, state, primary_color, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  type EventWithTenant = {
    id: string; name: string; event_date: string | null; tenant_id: string
    tenants: { name: string; slug: string; primary_color: string | null } | null
  }

  const events = (recentEvents ?? []) as unknown as EventWithTenant[]

  return (
    <div className="p-8 max-w-7xl space-y-8">
      {/* Header */}
      <div>
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
        <h1 className="text-3xl font-black text-white tracking-tight">Platform Overview</h1>
        <p className="text-zinc-500 text-sm mt-1">Full control of the Turn4 network</p>
      </div>

      {/* Primary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Tracks', value: tracksCount ?? 0, href: '/admin/tracks' },
          { label: 'Total Drivers', value: driversCount ?? 0, href: '/admin/drivers' },
          { label: 'Race Nights Run', value: racesCount ?? 0, href: '/admin/results' },
          { label: 'Total Results', value: resultsCount ?? 0, href: '/admin/results' },
        ].map((s) => (
          <a
            key={s.label}
            href={s.href}
            className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 hover:border-zinc-600 transition-colors group"
          >
            <p className="text-4xl font-black text-[#E8651A] tabular-nums mb-2 group-hover:scale-105 transition-transform origin-left">
              {s.value.toLocaleString()}
            </p>
            <p className="text-zinc-400 text-sm">{s.label}</p>
          </a>
        ))}
      </div>

      {/* Growth — this month */}
      <div>
        <h2 className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-3">This Month</h2>
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'New Tracks', value: newTracksMonth ?? 0 },
            { label: 'New Drivers', value: newDriversMonth ?? 0 },
            { label: 'New Events', value: newEventsMonth ?? 0 },
          ].map((s) => (
            <div key={s.label} className="bg-[#111111] border border-zinc-800 rounded-xl p-5 flex items-center justify-between">
              <p className="text-zinc-500 text-sm">{s.label}</p>
              <p className="text-2xl font-black text-white tabular-nums">{s.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-3">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <a href="/onboarding" className="bg-[#E8651A] hover:bg-[#16a34a] text-black font-bold px-5 py-2.5 rounded-lg text-sm transition-colors">
            + Onboard New Track
          </a>
          <a href="/admin/announcements" className="bg-zinc-800 hover:bg-zinc-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition-colors">
            Send Announcement
          </a>
          <a href="/admin/users" className="bg-zinc-800 hover:bg-zinc-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition-colors">
            Manage Users
          </a>
          <a href="/admin/results" className="bg-zinc-800 hover:bg-zinc-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition-colors">
            View All Results
          </a>
        </div>
      </div>

      {/* Activity feed — 3 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Recent completed events */}
        <div>
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Last Race Nights</h2>
          <div className="space-y-2">
            {events.length === 0 && (
              <p className="text-zinc-700 text-sm py-4 text-center border border-zinc-800 rounded-lg">No completed events yet</p>
            )}
            {events.map((ev) => (
              <div key={ev.id} className="bg-zinc-900 border border-zinc-800 rounded-lg p-3.5">
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: ev.tenants?.primary_color ?? '#E8651A' }}
                  />
                  <p className="text-xs text-zinc-500 truncate">{ev.tenants?.name ?? 'Unknown track'}</p>
                </div>
                <p className="text-sm font-semibold text-white">{ev.name}</p>
                {ev.event_date && (
                  <p className="text-xs text-zinc-600 mt-0.5">
                    {new Date(ev.event_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Recent drivers */}
        <div>
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">New Drivers</h2>
          <div className="space-y-2">
            {(!recentDrivers || recentDrivers.length === 0) && (
              <p className="text-zinc-700 text-sm py-4 text-center border border-zinc-800 rounded-lg">No drivers yet</p>
            )}
            {(recentDrivers ?? []).map((d) => (
              <div key={d.id as string} className="bg-zinc-900 border border-zinc-800 rounded-lg p-3.5 flex items-center justify-between">
                <p className="text-sm font-semibold text-white">
                  {d.first_name as string} {d.last_name as string}
                </p>
                <p className="text-xs text-zinc-600">
                  {new Date(d.created_at as string).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Recent tracks */}
        <div>
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">New Tracks</h2>
          <div className="space-y-2">
            {(!recentTracks || recentTracks.length === 0) && (
              <p className="text-zinc-700 text-sm py-4 text-center border border-zinc-800 rounded-lg">No tracks yet</p>
            )}
            {(recentTracks ?? []).map((t) => (
              <div key={t.id as string} className="bg-zinc-900 border border-zinc-800 rounded-lg p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: (t.primary_color as string | null) ?? '#E8651A' }}
                  />
                  <div>
                    <p className="text-sm font-semibold text-white">{t.name as string}</p>
                    {(t.city || t.state) && (
                      <p className="text-xs text-zinc-600">
                        {[t.city, t.state].filter(Boolean).join(', ')}
                      </p>
                    )}
                  </div>
                </div>
                <a href={`/${t.slug as string}`} className="text-xs text-[#E8651A] hover:text-green-400">
                  View →
                </a>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}
