'use server'

import { createAdminClient, createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { logActivity } from '@/lib/activity'

export async function updateFavoriteTrack(
  driverId: string,
  trackId: string | null,
): Promise<{ error?: string }> {
  const admin = createAdminClient()
  const { error } = await admin
    .from('drivers')
    .update({ favorite_track_id: trackId } as object)
    .eq('id', driverId)
  if (error) return { error: error.message }
  revalidatePath('/my-profile')
  revalidatePath(`/driver/${driverId}`)
  return {}
}

// unified update — any subset of driver columns
export async function saveDriverSection(
  driverId: string,
  data: Record<string, unknown>,
): Promise<{ error?: string }> {
  const admin = createAdminClient()
  const { error } = await admin
    .from('drivers')
    .update(data as object)
    .eq('id', driverId)

  if (error) return { error: error.message }
  revalidatePath('/my-profile')
  revalidatePath(`/drivers/${driverId}`)
  revalidatePath(`/driver/${driverId}`)
  return {}
}

// unified car update — updates the primary car for a driver
export async function saveCarSection(
  driverId: string,
  data: Record<string, unknown>,
): Promise<{ error?: string }> {
  const admin = createAdminClient()
  const { error } = await admin
    .from('cars')
    .update(data as object)
    .eq('driver_id', driverId)
    .eq('is_primary', true)

  if (error) return { error: error.message }
  revalidatePath('/my-profile')
  revalidatePath(`/drivers/${driverId}`)
  revalidatePath(`/driver/${driverId}`)
  return {}
}

// backward compat — delegates to saveDriverSection + saveCarSection
export async function updatePersonalInfo(
  driverId: string,
  data: {
    first_name: string
    last_name: string
    city: string | null
    state: string | null
    bio: string | null
    avatar_url: string | null
  },
): Promise<{ error?: string }> {
  if (!data.first_name?.trim() || !data.last_name?.trim()) {
    return { error: 'First and last name are required.' }
  }
  return saveDriverSection(driverId, {
    first_name: data.first_name.trim(),
    last_name: data.last_name.trim(),
    city: data.city || null,
    state: data.state || null,
    bio: data.bio || null,
    avatar_url: data.avatar_url || null,
  })
}

// backward compat — updates primary car color/make
export async function updateKartInfo(
  driverId: string,
  data: {
    color: string | null
    make: string | null
  },
): Promise<{ error?: string }> {
  return saveCarSection(driverId, {
    color: data.color || null,
    make: data.make || null,
  })
}

// update a car record by car id
export async function updateCarInfo(
  carId: string,
  driverId: string,
  data: Record<string, unknown>,
): Promise<{ error?: string }> {
  const admin = createAdminClient()
  const { error } = await admin
    .from('cars')
    .update(data as object)
    .eq('id', carId)
    .eq('driver_id', driverId)

  if (error) return { error: error.message }
  revalidatePath('/my-profile')
  revalidatePath(`/drivers/${driverId}`)
  revalidatePath(`/driver/${driverId}`)
  return {}
}

export async function claimResults(
  driverId: string,
  resultIds: string[],
): Promise<{ error?: string }> {
  if (!resultIds.length) return { error: 'No results selected.' }
  const admin = createAdminClient()
  const { error } = await admin
    .from('results')
    .update({ driver_id: driverId } as object)
    .in('id', resultIds)

  if (error) return { error: error.message }
  revalidatePath('/my-profile')
  revalidatePath(`/driver/${driverId}`)
  return {}
}

export async function linkDriverToProfile(
  profileId: string,
  driverId: string,
): Promise<{ error?: string }> {
  const admin = createAdminClient()

  // Verify driver isn't already claimed
  const { data: existing } = await admin
    .from('drivers')
    .select('profile_id')
    .eq('id', driverId)
    .single()

  if ((existing as Record<string, unknown>)?.profile_id) {
    return { error: 'This driver profile is already claimed.' }
  }

  const { error: dErr } = await admin
    .from('drivers')
    .update({ profile_id: profileId, is_claimed: true } as object)
    .eq('id', driverId)
  if (dErr) return { error: dErr.message }

  const { error: pErr } = await admin
    .from('profiles')
    .update({ driver_id: driverId, is_driver: true } as object)
    .eq('id', profileId)
  if (pErr) return { error: pErr.message }

  revalidatePath('/my-profile')
  return {}
}

export async function createAndLinkDriver(
  profileId: string,
  email: string,
  firstName: string,
  lastName: string,
): Promise<{ error?: string; driverId?: string }> {
  const admin = createAdminClient()

  const { data: driver, error: dErr } = await admin
    .from('drivers')
    .insert({
      first_name: firstName,
      last_name: lastName,
      profile_id: profileId,
      is_active: true,
      is_claimed: true,
      avatar_url: null,
    } as object)
    .select('id')
    .single()

  if (dErr || !driver) return { error: dErr?.message ?? 'Failed to create driver' }

  await admin.from('cars').insert({
    driver_id: driver.id,
    car_number: '0',
    color: '#ff5a1f',
    is_primary: true,
    is_active: true,
  } as object)

  const { error: pErr } = await admin
    .from('profiles')
    .update({ driver_id: driver.id, is_driver: true } as object)
    .eq('id', profileId)
  if (pErr) return { error: pErr.message }

  // Log driver_joined activity
  void logActivity({
    verb: 'driver_joined',
    headline: `${firstName} ${lastName} joined Turn4`,
    actorDriverId: driver.id as string,
    payload: {
      driver_name: `${firstName} ${lastName}`,
      driver_id: driver.id as string,
      car_number: '0',
      car_color: '#ff5a1f',
    },
  })

  revalidatePath('/my-profile')
  return { driverId: driver.id as string }
}

export interface DriverRegistrationData {
  email: string
  password: string
  firstName: string
  lastName: string
  carNumber: string
  carColor: string
  city: string
  state: string
}

export async function registerDriver(
  data: DriverRegistrationData,
): Promise<{ error?: string }> {
  const admin = createAdminClient()
  const anonClient = await createClient()

  // Step 1 — Create auth user (DB trigger creates profile row)
  const { data: authData, error: authError } = await anonClient.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: {
        first_name: data.firstName,
        last_name: data.lastName,
        role: 'driver',
      },
    },
  })
  if (authError) return { error: authError.message }
  const userId = authData.user?.id
  if (!userId) return { error: 'Failed to create account' }

  // Step 2 — Confirm email immediately
  await admin.auth.admin.updateUserById(userId, { email_confirm: true })

  // Step 3 — Wait for trigger, then update profile
  await new Promise(resolve => setTimeout(resolve, 1000))
  await admin
    .from('profiles')
    .update({ role: 'driver', first_name: data.firstName, last_name: data.lastName } as object)
    .eq('id', userId)

  // Step 4 — Create driver record WITHOUT profile_id (avoids FK race condition)
  const { data: driver, error: driverErr } = await admin
    .from('drivers')
    .insert({
      first_name: data.firstName,
      last_name: data.lastName,
      city: data.city || null,
      state: data.state || null,
      is_active: true,
      is_claimed: true,
    } as object)
    .select('id')
    .single()

  if (driverErr || !driver) return { error: driverErr?.message ?? 'Failed to create driver' }

  // Step 5 — Create primary car
  await admin.from('cars').insert({
    driver_id: driver.id,
    car_number: data.carNumber || '0',
    color: data.carColor || '#ff5a1f',
    is_primary: true,
    is_active: true,
  } as object)

  // Step 6 — Link profile → driver (and set profile_id on driver now that profile row exists)
  await Promise.all([
    admin
      .from('profiles')
      .update({ driver_id: driver.id, is_driver: true } as object)
      .eq('id', userId),
    admin
      .from('drivers')
      .update({ profile_id: userId } as object)
      .eq('id', driver.id),
  ])

  // Step 7 — Sign them in so session cookie is set
  const { error: signInErr } = await anonClient.auth.signInWithPassword({
    email: data.email,
    password: data.password,
  })
  if (signInErr) return { error: signInErr.message }

  // Step 8 — Clear any stale tenant cookie (drivers don't have one)
  const cookieStore = await cookies()
  cookieStore.delete('active_tenant_id')

  // Log driver_joined activity
  void logActivity({
    verb: 'driver_joined',
    headline: `${data.firstName} ${data.lastName} joined Turn4`,
    actorDriverId: driver.id as string,
    payload: {
      driver_name: `${data.firstName} ${data.lastName}`,
      driver_id: driver.id as string,
      car_number: data.carNumber || '0',
      car_color: data.carColor || '#ff5a1f',
    },
  })

  revalidatePath('/my-profile')
  return {}
}
