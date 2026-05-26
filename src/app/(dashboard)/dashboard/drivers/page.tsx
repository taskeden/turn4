import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { AddDriverForm } from './add-driver-form'
import { DriversGrid } from './drivers-grid'

export default async function DriversPage() {
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()

  const { data: trackHistory } = await supabase
    .from('driver_track_history')
    .select('driver_id, starts, wins, top5s, top10s')
    .eq('tenant_id', activeTenantId)

  const driverIds = trackHistory?.map((h) => h.driver_id) ?? []

  const [driversResult, carsResult, tenantResult] = await Promise.all([
    driverIds.length > 0
      ? supabase
          .from('drivers')
          .select('id, first_name, last_name, city, state, avatar_url, bio, is_active')
          .in('id', driverIds)
          .eq('is_active', true)
          .order('last_name', { ascending: true })
      : { data: [] },
    driverIds.length > 0
      ? supabase.from('cars').select('driver_id, car_number, color').in('driver_id', driverIds).eq('is_primary', true)
      : { data: [] },
    supabase.from('tenants').select('name').eq('id', activeTenantId).single(),
  ])

  const drivers = driversResult.data ?? []
  const cars = carsResult.data ?? []
  const tenantName = (tenantResult.data?.name as string | null) ?? 'My Track'

  const driversWithData = drivers.map((driver) => {
    const history = trackHistory?.find((h) => h.driver_id === driver.id)
    const car = cars.find((c) => c.driver_id === driver.id)
    return {
      id: driver.id as string,
      first_name: driver.first_name as string,
      last_name: driver.last_name as string,
      city: driver.city as string | null,
      state: driver.state as string | null,
      avatar_url: driver.avatar_url as string | null,
      car_number: (car?.car_number as string | null) ?? '?',
      car_color: (car?.color as string | null) ?? '#666666',
      starts: (history?.starts as number) ?? 0,
      wins: (history?.wins as number) ?? 0,
      top5s: (history?.top5s as number) ?? 0,
      top10s: (history?.top10s as number) ?? 0,
    }
  })

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black text-white">Drivers</h1>
          <p className="text-zinc-500 text-sm mt-1">
            {driversWithData.length} drivers at {tenantName}
          </p>
        </div>
        <AddDriverForm />
      </div>
      <DriversGrid drivers={driversWithData} />
    </div>
  )
}
