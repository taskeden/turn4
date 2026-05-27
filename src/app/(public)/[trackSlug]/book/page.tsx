import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { formatDateShort } from '@/lib/utils'

export default async function BookingPage({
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

  const { data: openEvents } = await supabase
    .from('events')
    .select('*')
    .eq('tenant_id', tenant.id)
    .eq('is_public', true)
    .in('status', ['published', 'open'])
    .gte('event_date', new Date().toISOString())
    .in('event_type', ['arrive_and_drive', 'rental_session', 'kart_league', 'junior_program'])
    .order('event_date', { ascending: true })

  const sessions = openEvents ?? []

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <header className="border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <a href={`/${trackSlug}`} className="text-sm text-zinc-500 hover:text-zinc-300">
            &larr; {tenant.name}
          </a>
          <h1 className="text-xl font-bold mt-1">Book a Session</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {sessions.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-zinc-500">No sessions open for booking right now.</p>
            <p className="text-zinc-600 text-sm mt-2">Check back soon or contact the track directly.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-zinc-400 text-sm mb-6">
              Select a session to book your spot. All sessions require a signed waiver.
            </p>
            {sessions.map((session) => (
              <div
                key={session.id}
                className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 hover:border-zinc-700 transition-colors"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold">{session.name}</h3>
                    <p className="text-sm text-zinc-400 mt-1">
                      {formatDateShort(session.event_date)} &middot;{' '}
                      {session.event_type.replace(/_/g, ' ')}
                    </p>
                  </div>
                  {session.entry_fee != null && (
                    <span className="text-2xl font-bold text-white">
                      ${Number(session.entry_fee).toFixed(0)}
                    </span>
                  )}
                </div>

                {session.description && (
                  <p className="text-sm text-zinc-400 mb-4">{session.description}</p>
                )}

                <div className="flex items-center gap-3">
                  <button className="flex-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold py-2.5 text-sm transition-colors">
                    Book Now
                  </button>
                  <a
                    href={`/${trackSlug}/results/${session.id}`}
                    className="rounded-lg border border-zinc-700 text-zinc-300 hover:text-white px-4 py-2.5 text-sm transition-colors"
                  >
                    Details
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
