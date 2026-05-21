'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import type { EventInsert } from '@/types/database'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'

export interface CreateEventState {
  error?: string
  fieldErrors?: Record<string, string>
}

export async function createEvent(
  _prevState: CreateEventState | undefined,
  formData: FormData,
): Promise<CreateEventState> {
  const name = (formData.get('name') as string)?.trim()
  const event_type = formData.get('event_type') as string
  const event_date = formData.get('event_date') as string
  const entry_fee = formData.get('entry_fee') as string
  const max_entries = formData.get('max_entries') as string
  const description = (formData.get('description') as string)?.trim()

  // Field validation
  const fieldErrors: Record<string, string> = {}
  if (!name) fieldErrors.name = 'Event name is required'
  if (!event_date) fieldErrors.event_date = 'Date and time is required'
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors }

  const supabase = await createClient()

  // Auth check
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return { error: 'Not authenticated. Please sign in again.' }
  }

  // Get tenant_id from the user's profile; fall back to The Handle if lookup fails
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (profileError || !profile?.tenant_id) {
    console.warn('[createEvent] profile lookup failed, using fallback tenant:', profileError?.message)
  }

  const tenantId = profile?.tenant_id ?? THE_HANDLE_TENANT_ID

  const insert: EventInsert = {
    tenant_id: tenantId,
    name,
    event_type: event_type as EventInsert['event_type'],
    event_date: new Date(event_date).toISOString(),
    status: 'draft',
    is_public: false,
    description: description || null,
    entry_fee: entry_fee ? parseFloat(entry_fee) : null,
    max_entries: max_entries ? parseInt(max_entries, 10) : null,
    session_type: null,
    doors_open: null,
    race_start: null,
    registration_opens: null,
    registration_closes: null,
    spectator_fee: null,
    surface_condition: null,
    flyer_url: null,
    notes: null,
  }

  const { data: event, error: insertError } = await supabase
    .from('events')
    .insert(insert)
    .select('id')
    .single()

  if (insertError) {
    console.error('[createEvent] insert failed:', insertError)
    return { error: `Failed to create event: ${insertError.message}` }
  }

  redirect(`/events/${event.id}`)
}

export async function updateEventStatus(eventId: string, status: string) {
  const supabase = createAdminClient()
  await supabase.from('events').update({ status }).eq('id', eventId)
  revalidatePath(`/events/${eventId}`)
  revalidatePath('/events')
}

export async function addEventEntry(
  eventId: string,
  eventClassId: string,
  firstName: string,
  lastName: string,
  carNumber: string,
): Promise<{ error?: string }> {
  const supabase = createAdminClient()

  // Create or find driver
  const { data: driver, error: driverError } = await supabase
    .from('drivers')
    .insert({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      is_active: true,
      profile_id: null,
      hometown: null,
      state: null,
      birthdate: null,
      license_number: null,
      photo_url: null,
      bio: null,
    })
    .select('id')
    .single()

  if (driverError || !driver) return { error: `Failed to create driver: ${driverError?.message}` }

  const { error: entryError } = await supabase
    .from('entries')
    .insert({
      event_id: eventId,
      event_class_id: eventClassId,
      driver_id: driver.id,
      car_number: carNumber.trim() || null,
      status: 'pending',
      car_id: null,
      transponder_number: null,
      entry_fee_paid: null,
      stripe_pi_id: null,
      waiver_signed: false,
      notes: null,
    })

  if (entryError) return { error: `Failed to add entry: ${entryError.message}` }

  revalidatePath(`/events/${eventId}`)
  return {}
}
