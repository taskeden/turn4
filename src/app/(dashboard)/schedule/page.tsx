import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { ScheduleClient } from './schedule-client'

export const dynamic = 'force-dynamic'

interface ClassRow {
  id: string
  name: string
  short_name: string | null
  color: string | null
  sort_order: number | null
}

interface EventClassRow {
  class_id: string
  classes: { name: string; short_name: string | null; color: string | null } | null
}

interface ScheduledEvent {
  id: string
  name: string
  slug: string | null
  status: string
  event_date: string
  gates_open_at: string | null
  race_start_at: string | null
  event_classes: EventClassRow[]
}

export default async function SchedulePage() {
  let tenantId: string
  try {
    tenantId = await getActiveTenantId()
  } catch {
    // getActiveTenantId redirects if no tenant — this is a fallback
    return <div className="p-8 text-zinc-400">No active track. Please complete onboarding.</div>
  }

  const supabase = createAdminClient()
  const today = new Date().toISOString()

  const [eventsRes, classesRes] = await Promise.all([
    supabase
      .from('events')
      .select(`
        id,
        name,
        slug,
        status,
        event_date,
        gates_open_at,
        race_start_at,
        event_classes (
          class_id,
          classes ( name, short_name, color )
        )
      `)
      .eq('tenant_id', tenantId)
      .or(`status.in.(scheduled,postponed,cancelled),event_date.gte.${today}`)
      .order('event_date', { ascending: true })
      .limit(60),
    supabase
      .from('classes')
      .select('id, name, short_name, color, sort_order')
      .eq('tenant_id', tenantId)
      .eq('status', 'active')
      .order('sort_order'),
  ])

  // Fetch pre-reg counts per event
  const events = (eventsRes.data ?? []) as unknown as ScheduledEvent[]
  const eventIds = events.map(e => e.id)

  let preRegCounts: Record<string, number> = {}
  if (eventIds.length > 0) {
    const { data: regRows } = await supabase
      .from('registrations')
      .select('event_id')
      .in('event_id', eventIds)
      .eq('status', 'registered')

    for (const r of regRows ?? []) {
      const eid = r.event_id as string
      preRegCounts[eid] = (preRegCounts[eid] ?? 0) + 1
    }
  }

  const classes = (classesRes.data ?? []) as ClassRow[]

  // Serialize events with pre-reg counts
  const serializedEvents = events.map(ev => ({
    id: ev.id,
    name: ev.name,
    slug: ev.slug,
    status: ev.status,
    event_date: ev.event_date,
    gates_open_at: ev.gates_open_at,
    race_start_at: ev.race_start_at,
    preRegCount: preRegCounts[ev.id] ?? 0,
    classes: (ev.event_classes ?? []).map(ec => ({
      class_id: ec.class_id,
      name: ec.classes?.name ?? 'Unknown',
      short_name: ec.classes?.short_name ?? null,
      color: ec.classes?.color ?? null,
    })),
  }))

  return (
    <ScheduleClient
      events={serializedEvents}
      classes={classes.map(c => ({
        id: c.id,
        name: c.name,
        short_name: c.short_name,
        color: c.color,
        sort_order: c.sort_order,
      }))}
    />
  )
}
