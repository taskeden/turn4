'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'
import { sendRegistrationConfirmation, sendNewRegistrationAlert } from '@/lib/email'
import { ensureTrackHistory } from '@/lib/track-history'

export interface RegistrationState {
  success?: boolean
  error?: string
  fieldErrors?: Record<string, string>
}

export async function registerForEvent(
  _prevState: RegistrationState | undefined,
  formData: FormData,
): Promise<RegistrationState> {
  const supabase = createAdminClient()

  const eventId = formData.get('event_id') as string
  // Get tenant from the event so public registration always uses the correct tenant
  const { data: eventRow } = await supabase
    .from('events')
    .select('tenant_id, name, slug, event_date, event_classes(id, entry_fee, classes(name))')
    .eq('id', eventId)
    .single()
  const activeTenantId = (eventRow?.tenant_id as string | null) ?? THE_HANDLE_TENANT_ID
  const eventClassId = formData.get('event_class_id') as string
  const firstName = (formData.get('first_name') as string)?.trim()
  const lastName = (formData.get('last_name') as string)?.trim()
  const carNumber = (formData.get('car_number') as string)?.trim()
  const engineType = (formData.get('engine_type') as string) || null
  const driverWeight = (formData.get('driver_weight') as string) || null
  const city = (formData.get('city') as string)?.trim() || null
  const state = (formData.get('state') as string)?.trim() || null
  const phone = (formData.get('phone') as string)?.trim() || null
  const emergencyContactName = (formData.get('emergency_contact_name') as string)?.trim() || null
  const emergencyContactPhone = (formData.get('emergency_contact_phone') as string)?.trim() || null
  const email = (formData.get('email') as string)?.trim().toLowerCase() || null
  const waiverAgreed = formData.get('waiver_agreed') === 'on'

  const fieldErrors: Record<string, string> = {}
  if (!firstName) fieldErrors.first_name = 'Required'
  if (!lastName) fieldErrors.last_name = 'Required'
  if (!carNumber) fieldErrors.car_number = 'Required'
  if (!eventClassId) fieldErrors.event_class_id = 'Select a class'
  if (!waiverAgreed) fieldErrors.waiver_agreed = 'You must agree to the waiver to register'
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors }

  // Find or create driver by name match
  const { data: existing } = await supabase
    .from('drivers')
    .select('id')
    .ilike('first_name', firstName)
    .ilike('last_name', lastName)
    .limit(1)

  let driverId: string

  if (existing && existing.length > 0) {
    driverId = existing[0].id
    if (city || state) {
      await supabase
        .from('drivers')
        .update({ city, state })
        .eq('id', driverId)
    }
  } else {
    const { data: newDriver, error: driverError } = await supabase
      .from('drivers')
      .insert({
        first_name: firstName,
        last_name: lastName,
        city,
        state,
        is_active: true,
        is_claimed: false,
        avatar_url: null,
        date_of_birth: null,
      })
      .select('id')
      .single()

    if (driverError || !newDriver) {
      return { error: `Could not create driver: ${driverError?.message}` }
    }
    driverId = newDriver.id
  }

  // Prevent duplicate registration for same event+class
  const { data: dupe } = await supabase
    .from('entries')
    .select('id')
    .eq('event_id', eventId)
    .eq('event_class_id', eventClassId)
    .eq('driver_id', driverId)
    .maybeSingle()

  if (dupe) {
    return { error: 'You are already registered for this class.' }
  }

  // Create car record
  let carId: string | null = null
  const { data: car } = await supabase
    .from('cars')
    .insert({
      driver_id: driverId,
      car_number: carNumber,
      is_primary: true,
      is_active: true,
    })
    .select('id')
    .single()
  carId = car?.id ?? null

  // Extra fields stored as JSON in notes
  const notes = JSON.stringify({
    engine_type: engineType,
    driver_weight: driverWeight ? parseInt(driverWeight, 10) : null,
    phone,
    email,
    emergency_contact_name: emergencyContactName,
    emergency_contact_phone: emergencyContactPhone,
    registered_via: 'public_form',
  })

  const { error: entryError } = await supabase.from('entries').insert({
    event_id: eventId,
    event_class_id: eventClassId,
    tenant_id: activeTenantId,
    driver_id: driverId,
    car_id: carId,
    car_number: carNumber,
    status: 'pending',
    tech_passed: false,
    entry_fee_paid: false,
    notes,
  } as object)

  if (entryError) {
    return { error: `Registration failed: ${entryError.message}` }
  }

  // Link the driver to this track so they appear on the dashboard Drivers tab
  await ensureTrackHistory(supabase, driverId, activeTenantId)

  // Fetch tenant info for emails (slug, name, contact email)
  const { data: tenant } = await supabase
    .from('tenants')
    .select('name, slug, email')
    .eq('id', activeTenantId)
    .single()

  // Resolve class name and entry fee from the event data
  const eventClasses = (eventRow?.event_classes as Record<string, unknown>[] | null) ?? []
  const matchedClass = eventClasses.find(
    (ec: Record<string, unknown>) => ec.id === eventClassId
  ) as Record<string, unknown> | undefined
  const classRecord = matchedClass?.classes as Record<string, unknown> | null
  const resolvedClassName = (classRecord?.name as string | null) ?? 'Unknown class'
  const resolvedEntryFee = (matchedClass?.entry_fee as number | null) ?? null

  // Send confirmation to driver if they provided email
  if (email) {
    await sendRegistrationConfirmation({
      to: email,
      driverName: `${firstName} ${lastName}`,
      carNumber,
      className: resolvedClassName,
      eventName: (eventRow?.name as string) ?? 'Race Night',
      eventDate: (eventRow?.event_date as string | null) ?? null,
      entryFee: resolvedEntryFee,
      trackName: (tenant?.name as string) ?? '',
      trackSlug: (tenant?.slug as string) ?? '',
      eventSlug: (eventRow?.slug as string) ?? '',
    })
  }

  // Notify track admin about new registration
  const trackEmail = tenant?.email as string | null
  if (trackEmail) {
    await sendNewRegistrationAlert({
      to: trackEmail,
      driverName: `${firstName} ${lastName}`,
      carNumber,
      className: resolvedClassName,
      eventName: (eventRow?.name as string) ?? 'Race Night',
      driverCity: city,
      driverState: state,
      phone,
    })
  }

  revalidatePath(`/events/${eventId}`)
  return { success: true }
}

export async function approveEntry(entryId: string, eventId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('entries')
    .update({ status: 'confirmed' })
    .eq('id', entryId)
  if (error) return { error: error.message }
  revalidatePath(`/events/${eventId}`)
  return {}
}

export async function removeEntry(entryId: string, eventId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const { error } = await supabase.from('entries').delete().eq('id', entryId)
  if (error) return { error: error.message }
  revalidatePath(`/events/${eventId}`)
  return {}
}
