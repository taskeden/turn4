import { createAdminClient } from '@/lib/supabase/server'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'
import { AddDriverForm } from './add-driver-form'
import { DriversGrid } from './drivers-grid'
import type { DriverSummary } from './drivers-grid'

export default async function DriversPage() {
  const supabase = createAdminClient()

  const { data: rows, error } = await supabase
    .from('driver_track_history')
    .select(`
      driver_id,
      events_started,
      wins,
      drivers (
        id,
        first_name,
        last_name,
        avatar_url,
        city,
        state,
        cars (
          car_number,
          is_primary
        )
      )
    `)
    .eq('tenant_id', THE_HANDLE_TENANT_ID)
    .order('wins', { ascending: false })

  if (error) {
    console.error('[drivers] query failed:', error.message)
  }

  const drivers: DriverSummary[] = (rows ?? []).flatMap((row) => {
    const d = Array.isArray(row.drivers) ? row.drivers[0] : row.drivers
    if (!d) return []

    const cars = (d.cars as { car_number: string; is_primary: boolean }[] | null) ?? []
    const primaryCar = cars.find((c) => c.is_primary) ?? cars[0] ?? null

    return [{
      id: d.id as string,
      firstName: d.first_name as string,
      lastName: d.last_name as string,
      avatarUrl: d.avatar_url as string | null,
      city: d.city as string | null,
      state: d.state as string | null,
      carNumber: primaryCar?.car_number ?? null,
      eventsStarted: (row.events_started as number) ?? 0,
      wins: (row.wins as number) ?? 0,
    }]
  })

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black text-white">Drivers</h1>
          <p className="text-zinc-500 text-sm mt-1">{drivers.length} registered at The Handle</p>
        </div>
        <AddDriverForm />
      </div>

      <DriversGrid drivers={drivers} />
    </div>
  )
}
