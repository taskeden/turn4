'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'

async function getTenantId(): Promise<string> {
  const store = await cookies()
  return store.get('active_tenant_id')?.value ?? THE_HANDLE_TENANT_ID
}

export interface CreateEventState {
  error?: string
  fieldErrors?: Record<string, string>
}

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export async function createEvent(
  _prevState: CreateEventState | undefined,
  formData: FormData,
): Promise<CreateEventState> {
  const name = (formData.get('name') as string)?.trim()
  const event_type = formData.get('event_type') as string
  const start_date = formData.get('event_date') as string
  const max_entries = formData.get('max_entries') as string
  const description = (formData.get('description') as string)?.trim()
  const entry_fee = formData.get('entry_fee') as string
  const classIds = formData.getAll('class_ids') as string[]

  const fieldErrors: Record<string, string> = {}
  if (!name) fieldErrors.name = 'Event name is required'
  if (!start_date) fieldErrors.event_date = 'Date and time is required'
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors }

  const supabase = createAdminClient()
  const activeTenantId = await getTenantId()

  const slugBase = toSlug(name)
  const slug = `${slugBase}-${Date.now()}`
  const entryFeeNum = entry_fee ? parseFloat(entry_fee) : null

  const { data: event, error: insertError } = await supabase
    .from('events')
    .insert({
      tenant_id: activeTenantId,
      name,
      slug,
      description: description || null,
      event_type,
      event_date: new Date(start_date).toISOString(),
      status: 'open',
      max_entries: max_entries ? parseInt(max_entries, 10) : null,
      is_public: true,
    } as object)
    .select('id')
    .single()

  if (insertError) {
    console.error('[createEvent] insert failed:', insertError)
    return { error: `Failed to create event: ${insertError.message}` }
  }

  // Create event_classes for each selected class
  if (classIds.length > 0) {
    const eventClassInserts = classIds.map(classId => ({
      event_id: event.id,
      class_id: classId,
      tenant_id: activeTenantId,
      status: 'scheduled',
      entry_fee: entryFeeNum,
    }))
    const { error: classError } = await supabase
      .from('event_classes')
      .insert(eventClassInserts as object[])
    if (classError) {
      console.error('[createEvent] event_classes insert failed:', classError)
    }
  }

  redirect(`/events/${event.id}`)
}

export async function deleteEvent(eventId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()

  // Fetch race IDs first — lineups FK references races, not events
  const { data: races } = await supabase
    .from('races')
    .select('id')
    .eq('event_id', eventId)

  const raceIds = (races ?? []).map((r) => r.id as string)

  // Delete in FK dependency order
  const { error: resultsError } = await supabase.from('results').delete().eq('event_id', eventId)
  if (resultsError) console.error('[deleteEvent] results:', resultsError.message)

  if (raceIds.length > 0) {
    const { error: lineupsError } = await supabase.from('lineups').delete().in('race_id', raceIds)
    if (lineupsError) console.error('[deleteEvent] lineups:', lineupsError.message)
  }

  const { error: racesError } = await supabase.from('races').delete().eq('event_id', eventId)
  if (racesError) console.error('[deleteEvent] races:', racesError.message)

  const { error: entriesError } = await supabase.from('entries').delete().eq('event_id', eventId)
  if (entriesError) console.error('[deleteEvent] entries:', entriesError.message)

  const { error: classesError } = await supabase.from('event_classes').delete().eq('event_id', eventId)
  if (classesError) console.error('[deleteEvent] event_classes:', classesError.message)

  const { error: financialsError } = await supabase.from('event_financials').delete().eq('event_id', eventId)
  if (financialsError) console.error('[deleteEvent] event_financials:', financialsError.message)

  const { error: eventError } = await supabase.from('events').delete().eq('id', eventId)
  if (eventError) {
    console.error('[deleteEvent] events:', eventError.message)
    return { error: eventError.message }
  }

  revalidatePath('/events')
  redirect('/events')
}

export async function updateEventStatus(eventId: string, status: string) {
  const supabase = createAdminClient()
  await supabase.from('events').update({ status }).eq('id', eventId)
  revalidatePath(`/events/${eventId}`)
  revalidatePath('/events')
  // Revalidate public pages so status changes propagate immediately
  revalidatePath('/', 'layout')
}

export async function addEventEntry(
  eventId: string,
  eventClassId: string,
  firstName: string,
  lastName: string,
  carNumber: string,
): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const activeTenantId = await getTenantId()

  // Create or find driver
  const { data: driver, error: driverError } = await supabase
    .from('drivers')
    .insert({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      is_active: true,
      is_claimed: false,
      city: null,
      state: null,
      avatar_url: null,
      date_of_birth: null,
    })
    .select('id')
    .single()

  if (driverError || !driver) return { error: `Failed to create driver: ${driverError?.message}` }

  const { error: entryError } = await supabase
    .from('entries')
    .insert({
      event_id: eventId,
      event_class_id: eventClassId,
      tenant_id: activeTenantId,
      driver_id: driver.id,
      car_id: null,
      car_number: carNumber.trim() || null,
      status: 'pending',
      tech_passed: false,
      entry_fee_paid: false,
    } as object)

  if (entryError) return { error: `Failed to add entry: ${entryError.message}` }

  revalidatePath(`/events/${eventId}`)
  return {}
}
