'use server'

import { createAdminClient, createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function preRegisterForEvent(
  eventId: string,
  classId: string,
): Promise<{ registrationId?: string; error?: string }> {
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()

  if (!user) {
    return { error: 'You must be logged in to pre-register.' }
  }

  const supabase = createAdminClient()

  // Check user has a driver profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_driver, driver_id')
    .eq('id', user.id)
    .single()

  if (!profile || !profile.is_driver || !profile.driver_id) {
    return { error: 'Create a driver profile first.' }
  }

  const driverId = profile.driver_id as string

  const { data: registration, error: insertError } = await supabase
    .from('registrations')
    .insert({
      event_id: eventId,
      class_id: classId,
      driver_id: driverId,
      user_id: user.id,
      status: 'registered',
    })
    .select('id')
    .single()

  if (insertError) {
    if (insertError.code === '23505') {
      return { error: 'You are already pre-registered for this class.' }
    }
    return { error: `Pre-registration failed: ${insertError.message}` }
  }

  revalidatePath(`/events/${eventId}`)

  return { registrationId: registration.id as string }
}

export async function cancelPreRegistration(
  registrationId: string,
): Promise<{ error?: string }> {
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()

  if (!user) {
    return { error: 'You must be logged in.' }
  }

  const supabase = createAdminClient()

  const { error } = await supabase
    .from('registrations')
    .update({ status: 'cancelled' })
    .eq('id', registrationId)
    .eq('user_id', user.id)

  if (error) {
    return { error: `Failed to cancel registration: ${error.message}` }
  }

  return {}
}

export interface RegistrationRow {
  id: string
  class_id: string
  driver_id: string | null
  status: string
  created_at: string
  driver_name: string
  class_name: string
}

export async function getEventRegistrations(eventId: string): Promise<{
  registrations: RegistrationRow[]
  countByClass: Record<string, number>
}> {
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('registrations')
    .select('id, class_id, driver_id, status, created_at, drivers(first_name, last_name), classes(name)')
    .eq('event_id', eventId)
    .eq('status', 'registered')
    .order('created_at', { ascending: true })

  if (error) {
    console.error('[getEventRegistrations]', error.message)
    return { registrations: [], countByClass: {} }
  }

  type RawReg = {
    id: string
    class_id: string
    driver_id: string | null
    status: string
    created_at: string
    drivers: { first_name: string; last_name: string } | null
    classes: { name: string } | null
  }

  const registrations: RegistrationRow[] = ((data ?? []) as unknown as RawReg[]).map(r => ({
    id: r.id,
    class_id: r.class_id,
    driver_id: r.driver_id,
    status: r.status,
    created_at: r.created_at,
    driver_name: r.drivers ? `${r.drivers.first_name} ${r.drivers.last_name}` : 'Unknown',
    class_name: r.classes?.name ?? 'Unknown',
  }))

  const countByClass: Record<string, number> = {}
  for (const reg of registrations) {
    countByClass[reg.class_id] = (countByClass[reg.class_id] ?? 0) + 1
  }

  return { registrations, countByClass }
}

export async function getUserRegistrations(eventId: string): Promise<string[]> {
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()

  if (!user) return []

  const supabase = createAdminClient()

  const { data } = await supabase
    .from('registrations')
    .select('class_id')
    .eq('event_id', eventId)
    .eq('user_id', user.id)
    .eq('status', 'registered')

  return (data ?? []).map(r => r.class_id as string)
}

export async function checkInPreReg(
  registrationId: string,
  eventId: string,
  eventClassId: string,
): Promise<{ error?: string }> {
  const supabase = createAdminClient()

  // Fetch registration
  const { data: reg, error: regErr } = await supabase
    .from('registrations')
    .select('driver_id, class_id, user_id')
    .eq('id', registrationId)
    .single()

  if (regErr || !reg) {
    return { error: 'Registration not found.' }
  }

  const driverId = reg.driver_id as string | null
  if (!driverId) {
    return { error: 'No driver linked to this pre-registration.' }
  }

  // Get tenant_id from event
  const { data: event } = await supabase
    .from('events')
    .select('tenant_id')
    .eq('id', eventId)
    .single()

  const tenantId = event?.tenant_id as string | undefined
  if (!tenantId) {
    return { error: 'Event not found.' }
  }

  // Check if entry already exists
  const { data: existingEntry } = await supabase
    .from('entries')
    .select('id')
    .eq('event_id', eventId)
    .eq('event_class_id', eventClassId)
    .eq('driver_id', driverId)
    .maybeSingle()

  if (!existingEntry) {
    const { error: entryErr } = await supabase
      .from('entries')
      .insert({
        event_id: eventId,
        event_class_id: eventClassId,
        tenant_id: tenantId,
        driver_id: driverId,
        car_id: null,
        car_number: null,
        status: 'checked_in',
        tech_passed: true,
        checked_in_at: new Date().toISOString(),
        entry_fee_paid: false,
      } as object)

    if (entryErr) {
      return { error: `Failed to create entry: ${entryErr.message}` }
    }
  } else {
    // Entry already exists — mark it checked in
    const { error: updateErr } = await supabase
      .from('entries')
      .update({ status: 'checked_in', checked_in_at: new Date().toISOString() })
      .eq('id', existingEntry.id)

    if (updateErr) {
      return { error: `Failed to update entry: ${updateErr.message}` }
    }
  }

  // Mark registration checked in
  await supabase
    .from('registrations')
    .update({ status: 'checked_in' })
    .eq('id', registrationId)

  revalidatePath(`/race-night/${eventId}`)

  return {}
}
