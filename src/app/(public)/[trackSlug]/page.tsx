import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { formatDateShort } from '@/lib/utils'
import type { Metadata } from 'next'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ trackSlug: string }>
}): Promise<Metadata> {
  const { trackSlug } = await params
  const supabase = await createClient()
  const { data: tenant } = await supabase
    .from('tenants')
    .select('name, description')
    .eq('slug', trackSlug)
    .single()

  return {
    title: tenant ? `${tenant.name} — Turn4` : 'Track — Turn4',
    description: tenant?.description ?? 'Race results and standings powered by Turn4',
  }
}

export default async function PublicTrackPage({
  params,
}: {
  params: Promise<{ trackSlug: string }>
}) {
  const { trackSlug } = await params
  const supabase = await createClient()

  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', trackSlug)
    .eq('is_active', true)
    .single()

  if (!tenant) notFound()

  const { data: upcomingEvents } = await supabase
    .from('events')
    .select('*')
    .eq('tenant_id', tenant.id)
    .eq('is_public', true)
    .gte('event_date', new Date().toISOString())
    .order('event_date', { ascending: true })
    .limit(5)

  const { data: recentResults } = await supabase
    .from('events')
    .select('*')
    .eq('tenant_id', tenant.id)
    .eq('status', 'completed')
    .order('event_date', { ascending: false })
    .limit(5)

  const events = upcomingEvents ?? []
  const results = recentResults ?? []

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <header className="border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">{tenant.name}</h1>
            {tenant.city && (
              <p className="text-sm text-zinc-400">{tenant.city}{tenant.state ? `, ${tenant.state}` : ''}</p>
            )}
          </div>
          <nav className="flex items-center gap-6 text-sm text-zinc-400">
            <a href={`/${trackSlug}/events`} className="hover:text-white transition-colors">Events</a>
            <a href={`/${trackSlug}/standings`} className="hover:text-white transition-colors">Standings</a>
            <a href={`/${trackSlug}/book`} className="bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 rounded-lg font-medium transition-colors">
              Book a Session
            </a>
          </nav>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10 space-y-10">
        {/* Upcoming events */}
        {events.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Upcoming Sessions</h2>
              <a href={`/${trackSlug}/events`} className="text-sm text-red-400 hover:text-red-300">
                View all
              </a>
            </div>
            <div className="space-y-2">
              {events.map((event) => (
                <a
                  key={event.id}
                  href={`/${trackSlug}/results/${event.id}`}
                  className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl px-5 py-4 hover:border-zinc-700 transition-colors"
                >
                  <div>
                    <p className="font-medium">{event.name}</p>
                    <p className="text-sm text-zinc-400 mt-0.5">
                      {formatDateShort(event.event_date)} &middot; {event.event_type.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                    event.status === 'open' ? 'bg-green-900/50 text-green-400' :
                    'bg-zinc-800 text-zinc-400'
                  }`}>
                    {event.status === 'open' ? 'Registration Open' : event.status}
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Recent results */}
        {results.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Recent Results</h2>
            </div>
            <div className="space-y-2">
              {results.map((event) => (
                <a
                  key={event.id}
                  href={`/${trackSlug}/results/${event.id}`}
                  className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl px-5 py-4 hover:border-zinc-700 transition-colors"
                >
                  <div>
                    <p className="font-medium">{event.name}</p>
                    <p className="text-sm text-zinc-400 mt-0.5">{formatDateShort(event.event_date)}</p>
                  </div>
                  <span className="text-xs text-zinc-500">View Results &rarr;</span>
                </a>
              ))}
            </div>
          </section>
        )}

        {events.length === 0 && results.length === 0 && (
          <div className="text-center py-16">
            <p className="text-zinc-500">No events posted yet. Check back soon.</p>
          </div>
        )}
      </main>

      <footer className="border-t border-zinc-800 mt-16">
        <div className="max-w-4xl mx-auto px-6 py-6 flex items-center justify-between">
          <p className="text-xs text-zinc-600">Powered by <a href="https://turn4.live" className="text-zinc-500 hover:text-zinc-300">Turn4</a></p>
          <p className="text-xs text-zinc-600">Racing Never Stops</p>
        </div>
      </footer>
    </div>
  )
}
