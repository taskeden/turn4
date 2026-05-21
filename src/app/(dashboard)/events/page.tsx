import { createAdminClient } from '@/lib/supabase/server'
import { formatDateShort } from '@/lib/utils'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'
import { EventsClient } from './events-client'

export default async function EventsPage() {
  const supabase = createAdminClient()

  const { data: events } = await supabase
    .from('events')
    .select('*, event_classes(id, classes(name))')
    .eq('tenant_id', THE_HANDLE_TENANT_ID)
    .order('event_date', { ascending: false })
    .limit(100)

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
          className="rounded-xl bg-[#E03A2F] hover:bg-[#c0312a] text-white font-bold px-4 py-2 text-sm transition-colors"
        >
          New Event
        </a>
      </div>

      <EventsClient events={allEvents as Parameters<typeof EventsClient>[0]['events']} />
    </div>
  )
}
