import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { formatDateShort } from '@/lib/utils'

export default async function PublicEventsPage({
  params,
}: {
  params: Promise<{ trackSlug: string }>
}) {
  const { trackSlug } = await params
  const supabase = createAdminClient()

  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name')
    .eq('slug', trackSlug)
    .single()

  if (!tenant) notFound()

  const { data: events } = await supabase
    .from('events')
    .select('*')
    .eq('tenant_id', tenant.id)
    .eq('is_public', true)
    .order('event_date', { ascending: false })
    .limit(50)

  const allEvents = events ?? []

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <header className="border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <a href={`/${trackSlug}`} className="text-sm text-zinc-500 hover:text-zinc-300">
            &larr; {tenant.name}
          </a>
          <h1 className="text-xl font-bold mt-1">All Events</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-2">
        {allEvents.length === 0 ? (
          <p className="text-zinc-500 text-sm text-center py-12">No events posted yet.</p>
        ) : (
          allEvents.map((event) => (
            <a
              key={event.id}
              href={`/${trackSlug}/results/${event.id}`}
              className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl px-5 py-4 hover:border-zinc-700 transition-colors block"
            >
              <div>
                <p className="font-medium">{event.name}</p>
                <p className="text-sm text-zinc-400 mt-0.5">
                  {formatDateShort(event.event_date)} &middot; {event.event_type.replace(/_/g, ' ')}
                </p>
              </div>
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                event.status === 'open' ? 'bg-green-900/50 text-green-400' :
                event.status === 'completed' ? 'bg-zinc-700 text-zinc-300' :
                event.status === 'in_progress' ? 'bg-yellow-900/50 text-yellow-400' :
                'bg-zinc-800 text-zinc-400'
              }`}>
                {event.status}
              </span>
            </a>
          ))
        )}
      </main>
    </div>
  )
}
