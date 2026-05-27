'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'

async function getTenantId(): Promise<string> {
  const store = await cookies()
  return store.get('active_tenant_id')?.value ?? THE_HANDLE_TENANT_ID
}

export interface DriverRow {
  first_name: string
  last_name: string
  car_number: string
  city: string
  state: string
  color: string
}

export interface ImportResult {
  imported: number
  skipped: number
  errors: string[]
}

export async function importDrivers(rows: DriverRow[]): Promise<ImportResult> {
  const supabase = createAdminClient()
  const tenantId = await getTenantId()

  let imported = 0
  let skipped = 0
  const errors: string[] = []

  for (const row of rows) {
    const firstName = row.first_name?.trim()
    const lastName = row.last_name?.trim()
    if (!firstName || !lastName) {
      skipped++
      continue
    }

    const { data: driver, error: driverError } = await supabase
      .from('drivers')
      .insert({
        first_name: firstName,
        last_name: lastName,
        city: row.city?.trim() || null,
        state: row.state?.trim() || null,
        is_active: true,
        is_claimed: false,
        avatar_url: null,
        date_of_birth: null,
      })
      .select('id')
      .single()

    if (driverError || !driver) {
      errors.push(`${firstName} ${lastName}: ${driverError?.message ?? 'unknown error'}`)
      continue
    }

    if (row.car_number?.trim()) {
      await supabase.from('cars').insert({
        driver_id: driver.id,
        car_number: row.car_number.trim(),
        color: row.color?.trim() || null,
        is_primary: true,
        is_active: true,
      })
    }

    await supabase.from('driver_track_history').insert({
      driver_id: driver.id,
      tenant_id: tenantId,
      starts: 0,
      wins: 0,
    })

    imported++
  }

  return { imported, skipped, errors }
}
