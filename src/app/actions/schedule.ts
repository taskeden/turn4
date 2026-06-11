'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { revalidatePath } from 'next/cache'

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function fmtMonthDay(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function combineDateAndTime(dateStr: string, timeStr: string): string {
  // dateStr: YYYY-MM-DD, timeStr: HH:MM or full ISO
  if (timeStr.includes('T')) return timeStr
  return `${dateStr}T${timeStr}:00`
}

export async function createScheduledNight(data: {
  name: string
  eventDate: string
  gatesOpenAt?: string
  raceStartAt?: string
  classIds: string[]
  notes?: string
}): Promise<{ eventId?: string; error?: string }> {
  const supabase = createAdminClient()
  let tenantId: string
  try {
    tenantId = await getActiveTenantId()
  } catch {
    return { error: 'No active track selected.' }
  }

  const slug = `${slugify(data.name)}-${Date.now()}`

  const gatesOpenAt = data.gatesOpenAt
    ? combineDateAndTime(data.eventDate, data.gatesOpenAt)
    : null
  const raceStartAt = data.raceStartAt
    ? combineDateAndTime(data.eventDate, data.raceStartAt)
    : null

  const { data: event, error: insertError } = await supabase
    .from('events')
    .insert({
      tenant_id: tenantId,
      name: data.name,
      slug,
      description: data.notes ?? null,
      event_type: 'race_night',
      event_date: new Date(data.eventDate).toISOString(),
      status: 'scheduled',
      is_public: true,
      gates_open_at: gatesOpenAt ? new Date(gatesOpenAt).toISOString() : null,
      race_start_at: raceStartAt ? new Date(raceStartAt).toISOString() : null,
    } as object)
    .select('id')
    .single()

  if (insertError || !event) {
    return { error: `Failed to create event: ${insertError?.message ?? 'unknown'}` }
  }

  if (data.classIds.length > 0) {
    const ecInserts = data.classIds.map(classId => ({
      event_id: event.id,
      class_id: classId,
      tenant_id: tenantId,
      status: 'check_in',
    }))
    const { error: ecError } = await supabase
      .from('event_classes')
      .insert(ecInserts as object[])
    if (ecError) {
      console.error('[createScheduledNight] event_classes error:', ecError.message)
    }
  }

  revalidatePath('/schedule')
  revalidatePath('/events')

  return { eventId: event.id }
}

export async function generateSeason(data: {
  dayOfWeek: number
  startDate: string
  endDate: string
  eventNameTemplate: string
  gatesOpenTime?: string
  raceStartTime?: string
  classIds: string[]
}): Promise<{ created: number; error?: string }> {
  const start = new Date(`${data.startDate}T12:00:00`)
  const end = new Date(`${data.endDate}T12:00:00`)

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return { created: 0, error: 'Invalid date range.' }
  }
  if (end < start) {
    return { created: 0, error: 'End date must be after start date.' }
  }

  // Collect all dates matching dayOfWeek
  const dates: Date[] = []
  const cursor = new Date(start)
  // Advance to the first matching day of week
  while (cursor.getDay() !== data.dayOfWeek) {
    cursor.setDate(cursor.getDate() + 1)
  }
  while (cursor <= end) {
    dates.push(new Date(cursor))
    cursor.setDate(cursor.getDate() + 7)
  }

  if (dates.length === 0) {
    return { created: 0, error: 'No matching dates found in range.' }
  }

  let created = 0
  for (const date of dates) {
    const dateStr = date.toISOString().slice(0, 10)
    const name = `${data.eventNameTemplate} — ${fmtMonthDay(date)}`
    const result = await createScheduledNight({
      name,
      eventDate: dateStr,
      gatesOpenAt: data.gatesOpenTime,
      raceStartAt: data.raceStartTime,
      classIds: data.classIds,
    })
    if (!result.error) created++
  }

  return { created }
}

export async function postponeEvent(
  eventId: string,
  options?: { rescheduledToDate?: string; reason?: string }
): Promise<{ error?: string }> {
  const supabase = createAdminClient()

  // Fetch event to get tenant, name
  const { data: event, error: fetchErr } = await supabase
    .from('events')
    .select('id, name, tenant_id')
    .eq('id', eventId)
    .single()

  if (fetchErr || !event) {
    return { error: 'Event not found.' }
  }

  const tenantId = event.tenant_id as string
  const eventName = event.name as string

  // Update event status
  const updatePayload: Record<string, unknown> = { status: 'postponed' }
  if (options?.reason) {
    updatePayload.description = options.reason
  }

  // If rescheduled date provided, create a new event linked to this one
  if (options?.rescheduledToDate) {
    const reschedResult = await createScheduledNight({
      name: `${eventName} (Rescheduled)`,
      eventDate: options.rescheduledToDate,
      classIds: [], // Caller can configure classes separately
    })
    if (reschedResult.eventId) {
      updatePayload.rescheduled_to_event_id = reschedResult.eventId
    }
  }

  const { error: updateErr } = await supabase
    .from('events')
    .update(updatePayload)
    .eq('id', eventId)

  if (updateErr) {
    return { error: `Failed to postpone event: ${updateErr.message}` }
  }

  // Fan out notifications
  await fanOutEventNotification({
    eventId,
    tenantId,
    kind: 'event_postponed',
    body: `${eventName} has been postponed`,
    subjectUrl: `/events/${eventId}`,
  })

  revalidatePath('/schedule')
  revalidatePath('/events')
  revalidatePath(`/events/${eventId}`)

  return {}
}

export async function cancelEvent(eventId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()

  const { data: event, error: fetchErr } = await supabase
    .from('events')
    .select('id, name, tenant_id')
    .eq('id', eventId)
    .single()

  if (fetchErr || !event) {
    return { error: 'Event not found.' }
  }

  const tenantId = event.tenant_id as string
  const eventName = event.name as string

  const { error: updateErr } = await supabase
    .from('events')
    .update({ status: 'cancelled' })
    .eq('id', eventId)

  if (updateErr) {
    return { error: `Failed to cancel event: ${updateErr.message}` }
  }

  await fanOutEventNotification({
    eventId,
    tenantId,
    kind: 'event_cancelled',
    body: `${eventName} has been cancelled`,
    subjectUrl: `/events/${eventId}`,
  })

  revalidatePath('/schedule')
  revalidatePath('/events')
  revalidatePath(`/events/${eventId}`)

  return {}
}

// ── Internal helpers ─────────────────────────────────────────────────────────

async function fanOutEventNotification({
  eventId,
  tenantId,
  kind,
  body,
  subjectUrl,
}: {
  eventId: string
  tenantId: string
  kind: string
  body: string
  subjectUrl: string
}) {
  const supabase = createAdminClient()

  // Pre-registered drivers
  const { data: regs } = await supabase
    .from('registrations')
    .select('user_id')
    .eq('event_id', eventId)
    .eq('status', 'registered')

  // Track followers
  const { data: followers } = await supabase
    .from('follows')
    .select('follower_user_id')
    .eq('followable_type', 'track')
    .eq('followable_id', tenantId)

  const recipientSet = new Set<string>()
  for (const r of regs ?? []) recipientSet.add(r.user_id as string)
  for (const f of followers ?? []) recipientSet.add(f.follower_user_id as string)

  if (recipientSet.size === 0) return

  const notifications = Array.from(recipientSet).map(userId => ({
    recipient_id: userId,
    kind,
    subject_type: 'event',
    subject_id: eventId,
    subject_url: subjectUrl,
    body,
  }))

  const { error } = await supabase.from('notifications').insert(notifications)
  if (error) {
    console.error('[fanOutEventNotification] insert error:', error.message)
  }
}
