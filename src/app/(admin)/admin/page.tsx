import { createAdminClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { formatDateShort } from '@/lib/utils'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string
  value: string | number
  sub?: string
  accent?: boolean
}) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
      <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">{label}</p>
      <p className={`text-3xl font-black tabular-nums ${accent ? 'text-[#22C55E]' : 'text-white'}`}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </p>
      {sub && <p className="text-xs text-zinc-600 mt-1">{sub}</p>}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminOverviewPage() {
  const admin = createAdminClient()

  const now = new Date()
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

  const [
    trackCountRes,
    driverCountRes,
    raceCountRes,
    resultsCountRes,
    recentEventsRes,
    newTracksRes,
    newDriversRes,
  ] = await Promise.all([
    admin.from('tenants').select('*', { count: 'exact', head: true }).eq('is_active', true),
    admin.from('drivers').select('*', { count: 'exact', head: true }).eq('is_active', true),
    admin.from('events').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
    admin.from('results').select('*', { count: 'exact', head: true }),
    admin
      .from('events')
      .select('id, name, event_date, tenant_id, tenants(name, slug)')
      .eq('status', 'completed')
      .order('event_date', { ascending: false })
      .limit(10),
    admin
      .from('tenants')
      .select('id, name, city, state, slug, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    admin
      .from('drivers')
      .select('id, first_name, last_name, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  const trackCount = trackCountRes.count ?? 0
  const driverCount = driverCountRes.count ?? 0
  const raceCount = raceCountRes.count ?? 0
  const resultsCount = resultsCountRes.count ?? 0

  const recentEvents = recentEventsRes.data ?? []
  const newTracks = newTracksRes.data ?? []
  const newDrivers = newDriversRes.data ?? []

  // Count new tracks this month
  const newTracksThisMonth = newTracks.filter(
    (t) => t.created_at && t.created_at >= firstOfMonth
  ).length

  return (
    <div className="p-8 max-w-7xl space-y-8">
      {/* Header */}
      <div>
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
        <h1 className="text-3xl font-black text-white tracking-tight">Network Overview</h1>
        <p className="text-zinc-500 text-sm mt-1">
          {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        </p>
      </div>

      {/* Primary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active Tracks" value={trackCount} sub="tenants on the platform" accent />
        <StatCard label="Active Drivers" value={driverCount} sub="across all tracks" />
        <StatCard label="Race Nights Run" value={raceCount} sub="completed events" />
        <StatCard label="Total Results" value={resultsCount} sub="result entries logged" />
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-2 gap-4">
        <StatCard
          label="New Tracks This Month"
          value={newTracksThisMonth}
          sub="joined since the 1st"
          accent={newTracksThisMonth > 0}
        />
        <StatCard
          label="Active This Season"
          value={trackCount}
          sub="tracks with at least 1 event in 2026"
        />
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-3 gap-6">
        {/* Recent race nights — 2/3 width */}
        <div className="col-span-2">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
              <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                Recent Race Nights
              </h2>
              <Link
                href="/admin/results"
                className="text-xs font-semibold text-[#22C55E] hover:text-green-400 transition-colors"
              >
                All results →
              </Link>
            </div>

            {recentEvents.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-zinc-600 text-sm">No completed events yet.</p>
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-zinc-800">
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">
                      Event
                    </th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">
                      Track
                    </th>
                    <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {recentEvents.map((event) => {
                    const tenant = event.tenants as unknown as { name: string; slug: string } | null
                    return (
                      <tr key={event.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="px-6 py-3.5">
                          <p className="text-sm font-semibold text-white">{event.name}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          {tenant ? (
                            <Link
                              href={`/${tenant.slug}`}
                              className="text-sm text-zinc-400 hover:text-white transition-colors"
                            >
                              {tenant.name}
                            </Link>
                          ) : (
                            <span className="text-sm text-zinc-600">—</span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <span className="text-sm text-zinc-500">
                            {event.event_date ? formatDateShort(event.event_date) : '—'}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right column — 1/3 width */}
        <div className="space-y-5">
          {/* New Tracks */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
              <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">New Tracks</h2>
              <Link
                href="/admin/tracks"
                className="text-xs font-semibold text-[#22C55E] hover:text-green-400 transition-colors"
              >
                All →
              </Link>
            </div>
            {newTracks.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-zinc-600 text-xs">No tracks yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/60">
                {newTracks.map((track) => (
                  <div key={track.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{track.name}</p>
                      {(track.city || track.state) && (
                        <p className="text-xs text-zinc-600">
                          {[track.city, track.state].filter(Boolean).join(', ')}
                        </p>
                      )}
                    </div>
                    <p className="text-xs text-zinc-600 flex-shrink-0">
                      {track.created_at ? formatDateShort(track.created_at) : '—'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* New Drivers */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
              <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">New Drivers</h2>
              <Link
                href="/admin/drivers"
                className="text-xs font-semibold text-[#22C55E] hover:text-green-400 transition-colors"
              >
                All →
              </Link>
            </div>
            {newDrivers.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-zinc-600 text-xs">No drivers yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/60">
                {newDrivers.map((driver) => (
                  <div key={driver.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-white truncate">
                      {driver.first_name} {driver.last_name}
                    </p>
                    <p className="text-xs text-zinc-600 flex-shrink-0">
                      {driver.created_at ? formatDateShort(driver.created_at) : '—'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex items-center gap-4 pt-2">
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest">Quick Actions</p>
        <Link
          href="/admin/tracks"
          className="flex items-center gap-2 px-4 py-2 bg-[#22C55E] hover:bg-[#16a34a] text-black text-sm font-bold rounded-lg transition-colors"
        >
          Add Track
        </Link>
        <Link
          href="/admin/drivers"
          className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-semibold rounded-lg transition-colors border border-zinc-700"
        >
          View All Drivers
        </Link>
      </div>
    </div>
  )
}
