'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'

export async function createDriver(
  _prevState: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string }> {
  const firstName = (formData.get('first_name') as string)?.trim()
  const lastName = (formData.get('last_name') as string)?.trim()
  const carNumber = (formData.get('car_number') as string)?.trim()
  const hometown = (formData.get('hometown') as string)?.trim()
  const state = (formData.get('state') as string)?.trim()
  const bio = (formData.get('bio') as string)?.trim()

  if (!firstName || !lastName) return { error: 'First and last name are required.' }

  const supabase = createAdminClient()

  const { data: driver, error: driverError } = await supabase
    .from('drivers')
    .insert({
      first_name: firstName,
      last_name: lastName,
      is_active: true,
      profile_id: null,
      hometown: hometown || null,
      state: state || null,
      birthdate: null,
      license_number: null,
      photo_url: null,
      bio: bio || null,
    })
    .select('id')
    .single()

  if (driverError || !driver) return { error: `Failed to create driver: ${driverError?.message}` }

  // Create car record if car number provided
  if (carNumber) {
    await supabase.from('cars').insert({
      driver_id: driver.id,
      number: carNumber,
      make: null,
      model: null,
      year: null,
      color: null,
      notes: null,
      is_active: true,
    })
  }

  revalidatePath('/drivers')
  return {}
}

export async function updateDriverStatus(driverId: string, isActive: boolean) {
  const supabase = createAdminClient()
  await supabase.from('drivers').update({ is_active: isActive }).eq('id', driverId)
  revalidatePath('/drivers')
}
