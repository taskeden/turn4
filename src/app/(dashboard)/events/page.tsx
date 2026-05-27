import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { formatCurrency } from '@/lib/utils'
import { DeleteEventButton } from './delete-event-button'

// ─── Types ────────────────────────────────────────────────────────────────────

interface EventClass {
  id: string
  entry_fee: number | null
  classes: {
    name: string
    short_name: string | null
    color: string | null
  } | null
}

interface EventRow {
  id: string
  name: string
  slug: string | null
  start_date: string
  status: string
  total_purse: number | null
  spectator_price: number | null
  event_type: string
  event_classes: EventClass[]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatEventDate(dateStr: string | null): string {
  if (!dateStr) return 'TBD'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return 'TBD'
  const weekday = d.toLocaleDateString('en-US', { weekday: 'long' })
  const month = d.toLocaleDateString('en-US', { month: 'long' })
  const day = d.getDate()
  const j = day % 10
  const k = day % 100
  const suffix =
    j === 1 && k !== 11 ? 'st'
    : j === 2 && k !== 12 ? 'nd'
    : j === 3 && k !== 13 ? 'rd'
    : 'th'
  return `${weekday}, ${month} ${day}${suffix}`
}

const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  registration_open: {
    label: 'Registration Open',
    cls: 'bg-orange-950/60 text-orange-400 border border-orange-900/40',
  },
  published: {
    label: 'Scheduled',
    cls: 'bg-zinc-800/80 text-zinc-400',
  },
  complete: {
    label: 'Complete',
    cls: 'bg-green-950/60 text-green-400 border border-green-900/40',
  },
  in_progress: {
    label: 'Live Now',
    cls: 'bg-red-950/60 text-red-400 border border-red-900/40',
  },
  open: {
    label: 'Open',
    cls: 'bg-green-950/60 text-green-400 border border-green-900/40',
  },
  draft: {
    label: 'Draft',
    cls: 'bg-zinc-900 text-zinc-600',
  },
}

// ─── Event card (server-rendered) ─────────────────────────────────────────────

function EventCard({ event, isPast }: { event: EventRow; isPast: boolean }) {
  const statusCfg = STATUS_CONFIG[event.status] ?? { label: event.status, cls: 'bg-zinc-800 text-zinc-400' }
  const isLive = event.status === 'in_progress'
  const classes = (event.event_classes ?? []).filter((ec) => ec.classes !== null)
  const firstClass = classes[0]
  const entryFee = firstClass?.entry_fee ?? null

  return (
    <div
      className={`bg-zinc-900/50 border rounded-2xl p-6 transition-all hover:border-white/[0.1] ${
        isLive ? 'border-red-900/40' : 'border-white/[0.06]'
      }`}
    >
      {/* Top row: name + status */}
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-black text-white leading-tight truncate">{event.name}</h3>
          <p className="text-sm text-zinc-500 mt-0.5">{formatEventDate(event.start_date)}</p>
        </div>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-lg whitespace-nowrap flex-shrink-0 ${statusCfg.cls}`}>
          {isLive && (
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse mr-1.5 align-middle" />
          )}
          {statusCfg.label}
        </span>
      </div>

      {/* Classes */}
      {classes.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {classes.map((ec) => (
            <span
              key={ec.id}
              className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300 bg-zinc-800/60 border border-white/[0.06] px-2.5 py-1 rounded-full"
            >
              {ec.classes?.color && (
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: ec.classes.color }}
                />
              )}
              {ec.classes?.short_name ?? ec.classes?.name ?? '—'}
              {ec.entry_fee != null && (
                <span className="text-zinc-500 ml-0.5">{formatCurrency(ec.entry_fee)}</span>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Purse + actions */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          {event.total_purse != null && event.total_purse > 0 && (
            <div>
              <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Total Purse</p>
              <p className="text-sm font-bold text-green-400">{formatCurrency(event.total_purse)}</p>
            </div>
          )}
          {event.spectator_price != null && event.spectator_price > 0 && (
            <div>
              <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Spectators</p>
              <p className="text-sm font-semibold text-zinc-300">{formatCurrency(event.spectator_price)}</p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!isPast && (
            <a
              href={`/race-night/${event.id}`}
              className="flex items-center gap-1.5 text-xs font-bold text-white bg-[#E8651A] hover:bg-[#c0312a] px-3 py-2 rounded-xl transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z" />
              </svg>
              Race Night
            </a>
          )}
          <a
            href={`/events/${event.id}`}
            className="text-xs font-bold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 px-3 py-2 rounded-xl transition-colors"
          >
            View Event
          </a>
          <DeleteEventButton eventId={event.id} eventName={event.name} />
        </div>
      </div>
    </div>
  )
}

// ─── Section header ────────────────────────────────────────────────────────────

function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <h2 className="text-xs font-black text-zinc-500 uppercase tracking-[0.15em]">{title}</h2>
      <span className="text-xs text-zinc-700 font-semibold">{count}</span>
      <div className="flex-1 h-px bg-white/[0.04]" />
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function EventsPage() {
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()

  const { data: tenantRow } = await supabase.from('tenants').select('name').eq('id', activeTenantId).single()
  const tenantName = (tenantRow?.name as string | null) ?? 'My Track'

  const { data: rawEvents, error } = await supabase
    .from('events')
    .select(`
      id,
      name,
      slug,
      event_date,
      status,
      total_purse,
      spectator_price,
      pit_pass_price,
      event_type,
      event_classes (
        id,
        class_id,
        entry_fee,
        classes (
          name,
          short_name,
          color
        )
      )
    `)
    .eq('tenant_id', activeTenantId)
    .order('event_date', { ascending: true })

  if (error) {
    console.error('[events] query failed:', error.message)
  }

  const allEvents: EventRow[] = (rawEvents ?? []).map((e) => ({
    id: e.id as string,
    name: e.name as string,
    slug: e.slug as string | null,
    start_date: e.event_date as string,
    status: e.status as string,
    total_purse: (e.total_purse as number | null) ?? null,
    spectator_price: (e.spectator_price as number | null) ?? null,
    event_type: e.event_type as string,
    event_classes: ((e.event_classes as unknown[]) ?? []).map((ec: unknown) => {
      const row = ec as {
        id: string
        entry_fee: number | null
        classes: { name: string; short_name: string | null; color: string | null } | null
      }
      return {
        id: row.id,
        entry_fee: row.entry_fee,
        classes: row.classes,
      }
    }),
  }))

  const todayMidnight = new Date()
  todayMidnight.setHours(0, 0, 0, 0)

  const upcoming = allEvents.filter(
    (e) => new Date(e.start_date) >= todayMidnight && e.status !== 'complete',
  )
  const past = allEvents.filter(
    (e) => e.status === 'complete' || new Date(e.start_date) < todayMidnight,
  )

  return (
    <div className="p-8 max-w-4xl">
      {/* Page header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black text-white">Events</h1>
          <p className="text-zinc-500 text-sm mt-1">{new Date().getFullYear()} season — {tenantName}</p>
        </div>
        <a
          href="/events/new"
          className="flex items-center gap-2 rounded-xl bg-[#E8651A] hover:bg-[#c0312a] text-white font-bold px-4 py-2.5 text-sm transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          New Event
        </a>
      </div>

      {allEvents.length === 0 ? (
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl px-6 py-20 text-center">
          <p className="text-zinc-500 text-sm">No events scheduled yet.</p>
          <a
            href="/events/new"
            className="inline-block mt-3 text-xs font-semibold text-[#E8651A] hover:text-red-400 transition-colors"
          >
            Create your first event →
          </a>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Upcoming */}
          {upcoming.length > 0 && (
            <section>
              <SectionHeader title="Upcoming" count={upcoming.length} />
              <div className="space-y-3">
                {upcoming.map((event) => (
                  <EventCard key={event.id} event={event} isPast={false} />
                ))}
              </div>
            </section>
          )}

          {/* Past */}
          {past.length > 0 && (
            <section>
              <SectionHeader title="Past" count={past.length} />
              <div className="space-y-3">
                {past.map((event) => (
                  <EventCard key={event.id} event={event} isPast={true} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
