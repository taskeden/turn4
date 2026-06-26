import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { RegistrationForm } from './registration-form'

export default async function RegistrationPage({
  params,
}: {
  params: Promise<{ trackSlug: string; eventSlug: string }>
}) {
  const { trackSlug, eventSlug } = await params
  const supabase = createAdminClient()

  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name, slug, city, state')
    .eq('slug', trackSlug)
    .maybeSingle()

  if (!tenant) notFound()

  const { data: event } = await supabase
    .from('events')
    .select('id, name, slug, status, event_date, description')
    .eq('tenant_id', tenant.id)
    .eq('slug', eventSlug)
    .maybeSingle()

  if (!event) notFound()

  const { data: eventClasses } = await supabase
    .from('event_classes')
    .select('id, entry_fee, classes(id, name)')
    .eq('event_id', event.id)
    .order('created_at')

  const classes = (eventClasses ?? []).map((ec) => {
    const cls = ec.classes as { name: string } | { name: string }[] | null
    const name = Array.isArray(cls) ? (cls[0]?.name ?? 'Unknown') : (cls?.name ?? 'Unknown')
    return { id: ec.id, name, entry_fee: ec.entry_fee as number | null }
  })

  // Registration is open for any upcoming/active event; closed only once the event
  // is over or cancelled. events.status is free text ('scheduled', 'open', 'live',
  // 'in_progress', 'completed', 'cancelled'…), so gate by the terminal states.
  const canRegister = !['completed', 'complete', 'cancelled', 'canceled'].includes(
    (event.status ?? '').toLowerCase(),
  )

  return (
    <RegistrationForm
      tenant={{ id: tenant.id, name: tenant.name, slug: tenant.slug }}
      event={{
        id: event.id,
        name: event.name,
        slug: event.slug,
        status: event.status,
        start_date: event.event_date as string | null,
      }}
      classes={classes}
      canRegister={canRegister}
    />
  )
}
