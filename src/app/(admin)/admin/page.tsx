import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const adminClient = createAdminClient()
  const { data: profile } = await adminClient
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin' && profile?.role !== 'super_admin') redirect('/')

  const [
    { count: tracksCount },
    { count: driversCount },
    { count: racesCount },
    { data: recentTracks },
    { data: recentDrivers },
  ] = await Promise.all([
    adminClient.from('tenants').select('*', { count: 'exact', head: true }).eq('is_active', true),
    adminClient.from('drivers').select('*', { count: 'exact', head: true }).eq('is_active', true),
    adminClient.from('events').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
    adminClient
      .from('tenants')
      .select('id, name, city, state, created_at, primary_color')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(5),
    adminClient
      .from('drivers')
      .select('id, first_name, last_name, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <div className="border-b border-zinc-800 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-[#22C55E] font-black text-xl tracking-widest">TURN4</span>
          <span className="text-zinc-700">|</span>
          <span className="text-zinc-400 text-sm">Admin</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-zinc-500 text-sm">{user.email}</span>
          <Link href="/api/auth/signout" className="text-sm text-zinc-400 hover:text-white transition-colors">
            Sign Out
          </Link>
        </div>
      </div>

      <div className="px-8 py-8 max-w-6xl">
        <h1 className="text-3xl font-black text-[#22C55E] mb-1">Platform Overview</h1>
        <p className="text-zinc-500 mb-8">Turn4 network at a glance</p>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-6 mb-10">
          <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
            <div className="text-4xl font-black text-white mb-1 tabular-nums">{tracksCount ?? 0}</div>
            <div className="text-zinc-400 text-sm">Active Tracks</div>
          </div>
          <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
            <div className="text-4xl font-black text-white mb-1 tabular-nums">{driversCount ?? 0}</div>
            <div className="text-zinc-400 text-sm">Registered Drivers</div>
          </div>
          <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
            <div className="text-4xl font-black text-white mb-1 tabular-nums">{racesCount ?? 0}</div>
            <div className="text-zinc-400 text-sm">Race Nights Completed</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex gap-4 mb-10">
          <Link
            href="/admin/tracks"
            className="bg-[#22C55E] text-black font-bold px-6 py-3 rounded-lg hover:bg-green-400 transition-colors"
          >
            Manage Tracks
          </Link>
          <Link
            href="/admin/drivers"
            className="bg-zinc-800 text-white font-bold px-6 py-3 rounded-lg hover:bg-zinc-700 transition-colors border border-zinc-700"
          >
            Manage Drivers
          </Link>
          <Link
            href="/admin/users"
            className="bg-zinc-800 text-white font-bold px-6 py-3 rounded-lg hover:bg-zinc-700 transition-colors border border-zinc-700"
          >
            Manage Users
          </Link>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-2 gap-8">
          <div>
            <h2 className="text-lg font-bold text-white mb-4">Recent Tracks</h2>
            <div className="space-y-3">
              {recentTracks && recentTracks.length > 0 ? recentTracks.map(track => (
                <div key={track.id} className="bg-zinc-900 rounded-lg p-4 border border-zinc-800 flex items-center gap-3">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: (track.primary_color as string | null) ?? '#22C55E' }}
                  />
                  <div className="min-w-0">
                    <div className="text-white font-semibold truncate">{track.name}</div>
                    {(track.city || track.state) && (
                      <div className="text-zinc-500 text-sm">
                        {[track.city, track.state].filter(Boolean).join(', ')}
                      </div>
                    )}
                  </div>
                </div>
              )) : (
                <div className="text-zinc-600 text-sm">No tracks yet</div>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold text-white mb-4">Recent Drivers</h2>
            <div className="space-y-3">
              {recentDrivers && recentDrivers.length > 0 ? recentDrivers.map(driver => (
                <div key={driver.id} className="bg-zinc-900 rounded-lg p-4 border border-zinc-800">
                  <div className="text-white font-semibold">
                    {driver.first_name} {driver.last_name}
                  </div>
                  <div className="text-zinc-500 text-sm">
                    {new Date(driver.created_at as string).toLocaleDateString()}
                  </div>
                </div>
              )) : (
                <div className="text-zinc-600 text-sm">No drivers yet</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
