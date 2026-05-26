import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { formatDateShort } from '@/lib/utils'
import Link from 'next/link'

type EventRow = {
  id: string
  name: string
  event_date: string
  event_type: string
  status: string
}

export default async function RaceNightPage() {
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()

  const today = new Date().toISOString()

  const [liveResult, upcomingResult] = await Promise.all([
    supabase.from('events').select('*').eq('tenant_id', activeTenantId).eq('status', 'in_progress').limit(1).maybeSingle(),
    supabase.from('events')
      .select('id, name, event_date, event_type, status')
      .eq('tenant_id', activeTenantId)
      .gte('event_date', today)
      .neq('status', 'in_progress')
      .order('event_date', { ascending: true })
      .limit(5),
  ])

  const liveEvent = liveResult.data as EventRow | null
  const upcomingEvents = (upcomingResult.data as EventRow[] | null) ?? []

  return (
    <div className="p-8 max-w-4xl space-y-8">

      <div>
        <h1 className="text-3xl font-black text-white tracking-tight">Race Night</h1>
        <p className="text-zinc-500 text-sm mt-1">Live scoring hub — runs your whole race night.</p>
      </div>

      {/* Live event */}
      {liveEvent ? (
        <div
          className="rounded-2xl p-8 border border-yellow-900/40"
          style={{ background: 'linear-gradient(135deg, rgba(234,179,8,0.08) 0%, rgba(234,179,8,0.03) 100%)' }}
        >
          <div className="flex items-center gap-3 mb-4">
            <span className="flex items-center gap-2 text-xs font-bold text-yellow-400 bg-yellow-950/60 border border-yellow-900/50 px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
              LIVE NOW
            </span>
          </div>
          <h2 className="text-2xl font-black text-white">{liveEvent.name}</h2>
          <p className="text-zinc-400 mt-1">{formatDateShort(liveEvent.event_date)}</p>
          <div className="mt-6 flex gap-3">
            <Link
              href={`/events/${liveEvent.id}`}
              className="flex items-center gap-2 bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-5 py-2.5 rounded-xl text-sm transition-colors"
            >
              Open Scoring
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </Link>
            <Link
              href={`/events/${liveEvent.id}`}
              className="flex items-center gap-2 border border-white/10 text-zinc-300 hover:text-white px-5 py-2.5 rounded-xl text-sm transition-colors"
            >
              View Entries
            </Link>
          </div>
        </div>
      ) : (
        /* Start Race Night CTA */
        <Link
          href="/events/new"
          className="flex items-center justify-between w-full rounded-2xl px-8 py-8 transition-all hover:brightness-110 group"
          style={{
            background: 'linear-gradient(135deg, #22C55E 0%, #b82d24 100%)',
            boxShadow: '0 8px 32px rgba(224, 58, 47, 0.35)',
          }}
        >
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center flex-shrink-0">
              <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z" />
              </svg>
            </div>
            <div>
              <div className="text-white font-black text-2xl tracking-tight">Start Race Night</div>
              <div className="text-red-200/70 text-sm mt-1">
                Create an event and kick off hot laps, heat races, B-main, and feature
              </div>
            </div>
          </div>
          <svg className="w-6 h-6 text-white/70 group-hover:text-white group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
          </svg>
        </Link>
      )}

      {/* Race format guide */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.06]">
          <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Tonight&apos;s Format</h2>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-4 gap-3">
            {[
              { step: '1', label: 'Hot Laps', desc: 'Drivers get track time, set times' },
              { step: '2', label: 'Heat Races', desc: 'Set the B-main and feature lineup' },
              { step: '3', label: 'B-Main', desc: 'Last chance to transfer to the feature' },
              { step: '4', label: 'Feature', desc: 'Main event — full points and payout' },
            ].map((item) => (
              <div key={item.step} className="rounded-xl bg-zinc-800/50 border border-white/[0.05] p-4">
                <div className="w-7 h-7 rounded-full bg-[#22C55E]/10 border border-[#22C55E]/30 flex items-center justify-center mb-3">
                  <span className="text-xs font-black text-[#22C55E]">{item.step}</span>
                </div>
                <p className="text-sm font-bold text-white">{item.label}</p>
                <p className="text-xs text-zinc-500 mt-1">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming events */}
      {upcomingEvents.length > 0 && (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Upcoming</h2>
            <Link href="/events" className="text-xs font-semibold text-[#22C55E] hover:text-red-400 transition-colors">
              All events →
            </Link>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {upcomingEvents.map((event) => {
              const d = new Date(event.event_date)
              return (
                <Link
                  key={event.id}
                  href={`/events/${event.id}`}
                  className="flex items-center gap-5 px-6 py-4 hover:bg-white/[0.02] transition-colors group"
                >
                  <div className="text-center w-9 flex-shrink-0">
                    <div className="text-[9px] font-bold text-zinc-600 tracking-wider uppercase">
                      {d.toLocaleDateString('en-US', { month: 'short' })}
                    </div>
                    <div className="text-2xl font-black text-white leading-tight">{d.getDate()}</div>
                  </div>
                  <div className="w-px h-10 bg-zinc-800 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{event.name}</p>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      {d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                  <Link
                    href={`/events/${event.id}`}
                    className="text-xs font-semibold text-[#22C55E] hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    Open →
                  </Link>
                </Link>
              )
            })}
          </div>
        </div>
      )}

    </div>
  )
}
