import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const admin = createAdminClient()
  const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'super_admin' && profile?.role !== 'admin') redirect('/')

  const [
    { count: tracksCount },
    { count: driversCount },
    { count: racesCount },
    { count: resultsCount },
    { data: tracks },
    { data: recentDrivers },
  ] = await Promise.all([
    admin.from('tenants').select('*', { count: 'exact', head: true }).eq('is_active', true),
    admin.from('drivers').select('*', { count: 'exact', head: true }).eq('is_active', true),
    admin.from('events').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
    admin.from('results').select('*', { count: 'exact', head: true }).eq('is_official', true),
    admin.from('tenants').select('id, name, slug, city, state, primary_color, is_active, plan, created_at').order('created_at', { ascending: false }),
    admin.from('drivers').select('id, first_name, last_name, created_at').order('created_at', { ascending: false }).limit(10),
  ])

  return (
    <div className="min-h-screen bg-black text-white">

      {/* Top bar */}
      <div className="border-b border-gray-800 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-bold text-green-500">TURN4</span>
          <span className="text-gray-600">|</span>
          <span className="text-gray-400 text-sm font-medium">Admin Panel</span>
        </div>
        <div className="flex items-center gap-6">
          <span className="text-gray-500 text-sm">{user.email}</span>
          <a href="/" className="text-sm text-gray-400 hover:text-white border border-gray-700 px-3 py-1 rounded">
            View Site
          </a>
        </div>
      </div>

      <div className="px-8 py-8 max-w-7xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-1">Platform Overview</h1>
          <p className="text-gray-500">Turn4 network — full control</p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-4 gap-4 mb-10">
          {[
            { label: 'Active Tracks', value: tracksCount ?? 0 },
            { label: 'Total Drivers', value: driversCount ?? 0 },
            { label: 'Race Nights Run', value: racesCount ?? 0 },
            { label: 'Official Results', value: resultsCount ?? 0 },
          ].map(stat => (
            <div key={stat.label} className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <div className="text-4xl font-bold mb-2 text-[#22C55E]">
                {stat.value}
              </div>
              <div className="text-gray-400 text-sm">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Quick actions */}
        <div className="flex gap-3 mb-10">
          <a href="/onboarding" className="bg-green-500 hover:bg-green-400 text-black font-bold px-5 py-2.5 rounded-lg text-sm">
            + Add New Track
          </a>
          <a href="/admin/tracks" className="bg-gray-800 hover:bg-gray-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm">
            All Tracks
          </a>
          <a href="/admin/drivers" className="bg-gray-800 hover:bg-gray-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm">
            All Drivers
          </a>
          <a href="/admin/users" className="bg-gray-800 hover:bg-gray-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm">
            All Users
          </a>
        </div>

        {/* Two column layout */}
        <div className="grid grid-cols-2 gap-8">

          {/* All Tracks */}
          <div>
            <h2 className="text-lg font-bold text-white mb-4">
              All Tracks ({tracksCount ?? 0})
            </h2>
            <div className="space-y-2">
              {tracks?.map(track => (
                <div key={track.id as string} className="bg-gray-900 border border-gray-800 rounded-lg p-4 flex items-center justify-between hover:border-gray-600 transition-colors">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: (track.primary_color as string | null) ?? '#22C55E' }}
                    />
                    <div>
                      <div className="text-white font-medium text-sm">{track.name as string}</div>
                      <div className="text-gray-500 text-xs">
                        {[track.city, track.state].filter(Boolean).join(', ')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-600 bg-gray-800 px-2 py-1 rounded">
                      {(track.plan as string | null) ?? 'free'}
                    </span>
                    <a href={`/${track.slug as string}`} className="text-green-500 text-xs hover:text-green-400">
                      View →
                    </a>
                  </div>
                </div>
              ))}
              {(!tracks || tracks.length === 0) && (
                <div className="text-gray-600 text-sm py-8 text-center border border-gray-800 rounded-lg">
                  No tracks yet.{' '}
                  <a href="/onboarding" className="text-green-500">Add the first one →</a>
                </div>
              )}
            </div>
          </div>

          {/* Recent Drivers */}
          <div>
            <h2 className="text-lg font-bold text-white mb-4">
              Recent Drivers
            </h2>
            <div className="space-y-2">
              {recentDrivers?.map(driver => (
                <div key={driver.id as string} className="bg-gray-900 border border-gray-800 rounded-lg p-4 flex items-center justify-between">
                  <div className="text-white font-medium text-sm">
                    {driver.first_name as string} {driver.last_name as string}
                  </div>
                  <div className="text-gray-500 text-xs">
                    {new Date(driver.created_at as string).toLocaleDateString()}
                  </div>
                </div>
              ))}
              {(!recentDrivers || recentDrivers.length === 0) && (
                <div className="text-gray-600 text-sm py-8 text-center border border-gray-800 rounded-lg">
                  No drivers yet
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
