import { createClient } from '@/lib/supabase/server'
import { formatDateShort } from '@/lib/utils'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'

export default async function EventsPage() {
  const supabase = await createClient()

  const { data: events } = await supabase
    .from('events')
    .select('*')
    .eq('tenant_id', THE_HANDLE_TENANT_ID)
    .order('event_date', { ascending: false })
    .limit(50)

  const allEvents = events ?? []

  return (
    <div className="p-8 max-w-6xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Events</h1>
          <p className="text-zinc-400 mt-1">Points races, test &amp; tune sessions, and special events</p>
        </div>
        <a
          href="/events/new"
          className="rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold px-4 py-2 text-sm transition-colors"
        >
          New Event
        </a>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {allEvents.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-zinc-500 text-sm">No events yet.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Event</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Date</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Type</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {allEvents.map((event) => (
                <tr key={event.id} className="hover:bg-zinc-800/50 transition-colors">
                  <td className="px-6 py-4">
                    <a href={`/events/${event.id}`} className="text-white hover:text-red-400 font-medium">
                      {event.name}
                    </a>
                  </td>
                  <td className="px-6 py-4 text-zinc-400">{formatDateShort(event.event_date)}</td>
                  <td className="px-6 py-4 text-zinc-400 capitalize">{event.event_type.replace(/_/g, ' ')}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      event.status === 'open' ? 'bg-green-900/50 text-green-400' :
                      event.status === 'in_progress' ? 'bg-yellow-900/50 text-yellow-400' :
                      event.status === 'completed' ? 'bg-zinc-700 text-zinc-300' :
                      event.status === 'cancelled' ? 'bg-red-900/50 text-red-400' :
                      'bg-zinc-800 text-zinc-400'
                    }`}>
                      {event.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
