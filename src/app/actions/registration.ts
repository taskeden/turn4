'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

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
        .update({ hometown: city, state })
        .eq('id', driverId)
    }
  } else {
    const { data: newDriver, error: driverError } = await supabase
      .from('drivers')
      .insert({
        first_name: firstName,
        last_name: lastName,
        hometown: city,
        state,
        is_active: true,
        profile_id: null,
        birthdate: null,
        license_number: null,
        photo_url: null,
        bio: null,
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
      number: carNumber,
      is_active: true,
      make: null,
      model: null,
      year: null,
      color: null,
      notes: null,
    })
    .select('id')
    .single()
  carId = car?.id ?? null

  // Extra fields stored as JSON in notes
  const notes = JSON.stringify({
    engine_type: engineType,
    driver_weight: driverWeight ? parseInt(driverWeight, 10) : null,
    phone,
    emergency_contact_name: emergencyContactName,
    emergency_contact_phone: emergencyContactPhone,
    registered_via: 'public_form',
  })

  const { error: entryError } = await supabase.from('entries').insert({
    event_id: eventId,
    event_class_id: eventClassId,
    driver_id: driverId,
    car_id: carId,
    car_number: carNumber,
    status: 'pending',
    waiver_signed: waiverAgreed,
    notes,
    transponder_number: null,
    entry_fee_paid: null,
    stripe_pi_id: null,
  })

  if (entryError) {
    return { error: `Registration failed: ${entryError.message}` }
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
