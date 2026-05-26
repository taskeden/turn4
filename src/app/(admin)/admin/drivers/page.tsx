import { createAdminClient } from '@/lib/supabase/server'
import { DriversTable } from './drivers-table'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DriverRow {
  id: string
  firstName: string
  lastName: string
  hometown: string | null
  state: string | null
  is_active: boolean
  created_at: string
  carNumber: string | null
  carColor: string | null
  trackName: string | null
  trackSlug: string | null
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminDriversPage() {
  const admin = createAdminClient()

  const driversRes = await admin
    .from('drivers')
    .select('id, first_name, last_name, hometown, state, is_active, created_at, cars(car_number, color, is_primary)')
    .eq('is_active', true)
    .order('last_name')

  const rawDrivers = driversRes.data ?? []
  const driverIds = rawDrivers.map((d) => d.id)

  let historyData: { driver_id: string; tenant_id: string; tenants: unknown }[] = []

  if (driverIds.length > 0) {
    const historyRes = await admin
      .from('driver_track_history')
      .select('driver_id, tenant_id, tenants(name, slug)')
      .in('driver_id', driverIds)
    historyData = (historyRes.data ?? []) as typeof historyData
  }

  // Build a map: driver_id -> first track found
  const trackByDriver: Record<string, { name: string; slug: string }> = {}
  for (const row of historyData) {
    if (!row.driver_id) continue
    if (trackByDriver[row.driver_id]) continue
    const t = row.tenants as { name: string; slug: string } | null
    if (t) trackByDriver[row.driver_id] = t
  }

  const drivers: DriverRow[] = rawDrivers.map((d) => {
    type CarShape = { car_number: string | null; color: string | null; is_primary: boolean | null }
    const carsRaw = d.cars as CarShape | CarShape[] | null
    const carsArr: CarShape[] = Array.isArray(carsRaw) ? carsRaw : carsRaw ? [carsRaw] : []
    const primaryCar = carsArr.find((c) => c.is_primary) ?? carsArr[0] ?? null

    const track = trackByDriver[d.id] ?? null

    return {
      id: d.id,
      firstName: d.first_name ?? '',
      lastName: d.last_name ?? '',
      hometown: d.hometown ?? null,
      state: d.state ?? null,
      is_active: d.is_active ?? true,
      created_at: d.created_at ?? '',
      carNumber: primaryCar?.car_number ?? null,
      carColor: primaryCar?.color ?? null,
      trackName: track?.name ?? null,
      trackSlug: track?.slug ?? null,
    }
  })

  // Collect unique tracks for the filter dropdown
  const trackOptions = Array.from(
    new Map(
      drivers
        .filter((d) => d.trackName && d.trackSlug)
        .map((d) => [d.trackSlug!, { name: d.trackName!, slug: d.trackSlug! }])
    ).values()
  ).sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="p-8">
      <DriversTable drivers={drivers} trackOptions={trackOptions} />
    </div>
  )
}
