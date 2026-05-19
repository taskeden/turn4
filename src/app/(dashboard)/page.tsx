import { createClient } from '@/lib/supabase/server'
import { formatCurrency, formatDateShort } from '@/lib/utils'

export default async function DashboardPage() {
  const supabase = await createClient()

  const [eventsResult, kartsResult] = await Promise.all([
    supabase
      .from('events')
      .select('*')
      .gte('event_date', new Date().toISOString())
      .order('event_date', { ascending: true })
      .limit(5),
    supabase
      .from('rental_karts')
      .select('*')
      .order('kart_number'),
  ])

  const upcomingEvents = eventsResult.data ?? []
  const karts = kartsResult.data ?? []

  const available = karts.filter(k => k.status === 'available').length
  const inUse = karts.filter(k => k.status === 'in_use').length
  const maintenance = karts.filter(k => k.status === 'maintenance').length

  const stats = [
    { label: 'Karts Available', value: available, color: 'text-green-400' },
    { label: 'Karts In Use', value: inUse, color: 'text-yellow-400' },
    { label: 'In Maintenance', value: maintenance, color: 'text-red-400' },
    { label: 'Total Fleet', value: karts.length, color: 'text-zinc-300' },
  ]

  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-zinc-400 mt-1">Track operations at a glance</p>
      </div>

      {/* Fleet status */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <p className="text-sm text-zinc-400">{stat.label}</p>
            <p className={`text-3xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Upcoming sessions */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Upcoming Sessions</h2>
          <a href="/dashboard/events/new" className="text-sm text-red-400 hover:text-red-300">
            + New Session
          </a>
        </div>

        {upcomingEvents.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-zinc-500">No upcoming sessions.</p>
            <a
              href="/dashboard/events/new"
              className="mt-3 inline-block text-sm text-red-400 hover:text-red-300"
            >
              Create your first session
            </a>
          </div>
        ) : (
          <div className="divide-y divide-zinc-800">
            {upcomingEvents.map((event) => (
              <a
                key={event.id}
                href={`/dashboard/events/${event.id}`}
                className="flex items-center justify-between px-6 py-4 hover:bg-zinc-800/50 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-white">{event.name}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {formatDateShort(event.event_date)} &middot; {event.event_type.replace(/_/g, ' ')}
                  </p>
                </div>
                <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                  event.status === 'open' ? 'bg-green-900/50 text-green-400' :
                  event.status === 'in_progress' ? 'bg-yellow-900/50 text-yellow-400' :
                  'bg-zinc-800 text-zinc-400'
                }`}>
                  {event.status}
                </span>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
