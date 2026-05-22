import { createAdminClient } from '@/lib/supabase/server'
import { PointsTable } from './points-table'

export default async function PointsPage() {
  const supabase = createAdminClient()

  const { data: standings, error } = await supabase
    .from('points_standings')
    .select('*')
    .eq('tenant_id', 'b2000000-0000-0000-0000-000000000001')
    .order('position', { ascending: true })

  if (error) console.error('standings error:', error)

  const driverIds = standings?.map(s => (s as Record<string, unknown>).driver_id as string) ?? []

  const [driversResult, carsResult] = driverIds.length > 0
    ? await Promise.all([
        supabase
          .from('drivers')
          .select('id, first_name, last_name, avatar_url')
          .in('id', driverIds),
        supabase
          .from('cars')
          .select('driver_id, car_number, color')
          .in('driver_id', driverIds)
          .eq('is_primary', true),
      ])
    : [{ data: [] }, { data: [] }]

  const drivers = driversResult.data ?? []
  const cars = carsResult.data ?? []

  const standingsWithData = (standings ?? []).map(s => {
    const row = s as Record<string, unknown>
    const driverId = row.driver_id as string
    const driver = drivers.find((d: Record<string, unknown>) => d.id === driverId) as Record<string, unknown> | undefined
    const car = cars.find((c: Record<string, unknown>) => c.driver_id === driverId) as Record<string, unknown> | undefined
    return {
      position: row.position as number,
      position_change: (row.position_change as number) ?? 0,
      points_total: row.points_total as number,
      points_behind_leader: (row.points_behind_leader as number) ?? 0,
      events_started: (row.events_started as number) ?? 0,
      wins: (row.wins as number) ?? 0,
      top5s: (row.top5s as number) ?? 0,
      top10s: (row.top10s as number) ?? 0,
      driver_name: driver ? `${driver.first_name} ${driver.last_name}` : 'Unknown',
      avatar_url: (driver?.avatar_url as string) ?? null,
      car_number: (car?.car_number as string) ?? '?',
      car_color: (car?.color as string) ?? '#666666',
    }
  })

  return (
    <div className="p-8 max-w-5xl">
      <PointsTable standings={standingsWithData} />
    </div>
  )
}
