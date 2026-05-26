'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'

async function getTenantId(): Promise<string> {
  const store = await cookies()
  return store.get('active_tenant_id')?.value ?? THE_HANDLE_TENANT_ID
}

export async function createDriver(
  _prevState: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string }> {
  const firstName = (formData.get('first_name') as string)?.trim()
  const lastName = (formData.get('last_name') as string)?.trim()
  const carNumber = (formData.get('car_number') as string)?.trim()
  const city = (formData.get('city') as string)?.trim()
  const state = (formData.get('state') as string)?.trim()

  if (!firstName || !lastName) return { error: 'First and last name are required.' }

  const supabase = createAdminClient()
  const activeTenantId = await getTenantId()

  const { data: driver, error: driverError } = await supabase
    .from('drivers')
    .insert({
      first_name: firstName,
      last_name: lastName,
      city: city || null,
      state: state || null,
      is_active: true,
      is_claimed: false,
      avatar_url: null,
      date_of_birth: null,
    })
    .select('id')
    .single()

  if (driverError || !driver) return { error: `Failed to create driver: ${driverError?.message}` }

  if (carNumber) {
    const { error: carError } = await supabase.from('cars').insert({
      driver_id: driver.id,
      car_number: carNumber,
      is_primary: true,
      is_active: true,
    })
    if (carError) return { error: `Driver created but failed to add car: ${carError.message}` }
  }

  const { error: historyError } = await supabase.from('driver_track_history').insert({
    driver_id: driver.id,
    tenant_id: activeTenantId,
    starts: 0,
    wins: 0,
  })
  if (historyError) return { error: `Driver created but failed to link to track: ${historyError.message}` }

  revalidatePath('/drivers')
  return {}
}

export async function updateDriverStatus(driverId: string, isActive: boolean) {
  const supabase = createAdminClient()
  await supabase.from('drivers').update({ is_active: isActive }).eq('id', driverId)
  revalidatePath('/drivers')
}

export async function updateCarColor(
  driverId: string,
  color: string,
): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('cars')
    .update({ color } as object)
    .eq('driver_id', driverId)
    .eq('is_primary', true)
  if (error) return { error: error.message }
  revalidatePath(`/drivers/${driverId}`)
  revalidatePath('/drivers')
  revalidatePath('/points')
  return {}
}

export async function updateDriverProfile(
  driverId: string,
  data: {
    first_name: string
    last_name: string
    city?: string | null
    state?: string | null
    bio?: string | null
    avatar_url?: string | null
    car_color?: string | null
  },
): Promise<{ error?: string }> {
  if (!data.first_name?.trim() || !data.last_name?.trim()) {
    return { error: 'First and last name are required.' }
  }
  const supabase = createAdminClient()

  const { error: dErr } = await supabase
    .from('drivers')
    .update({
      first_name: data.first_name.trim(),
      last_name: data.last_name.trim(),
      city: data.city || null,
      state: data.state || null,
      bio: data.bio || null,
      avatar_url: data.avatar_url || null,
    } as object)
    .eq('id', driverId)

  if (dErr) return { error: dErr.message }

  if (data.car_color) {
    await supabase
      .from('cars')
      .update({ color: data.car_color } as object)
      .eq('driver_id', driverId)
      .eq('is_primary', true)
  }

  revalidatePath(`/drivers/${driverId}`)
  revalidatePath('/drivers')
  revalidatePath('/points')
  revalidatePath('/profile')
  return {}
}

export async function claimDriverProfile(
  profileId: string,
  driverId: string,
): Promise<{ error?: string }> {
  const supabase = createAdminClient()

  const { data: existing } = await supabase
    .from('drivers')
    .select('profile_id')
    .eq('id', driverId)
    .single()

  if ((existing as Record<string, unknown>)?.profile_id) {
    return { error: 'This driver profile is already claimed by another account.' }
  }

  const { error } = await supabase
    .from('drivers')
    .update({ profile_id: profileId, is_claimed: true } as object)
    .eq('id', driverId)

  if (error) return { error: error.message }
  revalidatePath('/profile')
  return {}
}
