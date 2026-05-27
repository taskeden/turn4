import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { EventSettings } from '@/app/actions/event-settings'
import { EventSettingsForm } from './settings-form'

function parseSettings(settings: unknown): EventSettings {
  if (!settings || typeof settings !== 'object') return {}
  const s = settings as Record<string, unknown>
  const eventSettings = s.eventSettings
  if (!eventSettings || typeof eventSettings !== 'object') return {}
  return eventSettings as EventSettings
}

export default async function EventSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()

  const [eventResult, eventClassesResult] = await Promise.all([
    supabase.from('events').select('*').eq('id', id).single(),
    supabase
      .from('event_classes')
      .select('*, classes(id, name, sort_order)')
      .eq('event_id', id)
      .eq('tenant_id', activeTenantId)
      .order('created_at'),
  ])

  if (!eventResult.data) notFound()

  const event = eventResult.data as Record<string, unknown>
  const eventClasses = (eventClassesResult.data ?? []) as Array<Record<string, unknown>>
  const settings = parseSettings(event.settings)

  const { data: tenantRow } = await supabase.from('tenants').select('slug').eq('id', activeTenantId).single()
  const trackSlug = (tenantRow?.slug as string | null) ?? 'the-handle'

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-6">
        <a href={`/events/${id}`} className="text-sm text-zinc-500 hover:text-zinc-300">
          ← Back to Event
        </a>
        <h1 className="text-2xl font-black text-white mt-2">Event Settings</h1>
        <p className="text-zinc-500 text-sm">{(event as Record<string, unknown>).name as string}</p>
      </div>
      <EventSettingsForm
        event={event}
        eventClasses={eventClasses}
        settings={settings}
        eventSlug={(event as Record<string, unknown>).slug as string ?? null}
        trackSlug={trackSlug}
      />
    </div>
  )
}
