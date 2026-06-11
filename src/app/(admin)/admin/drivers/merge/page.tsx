import { createAdminClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { MergeClient } from './merge-client'

type DriverRecord = {
  id: string
  first_name: string | null
  last_name: string | null
  city: string | null
  state: string | null
  is_claimed: boolean | null
  is_active: boolean
  career_starts: number | null
  career_wins: number | null
  carNumber: string | null
}

type SuspectedGroup = {
  name: string
  drivers: DriverRecord[]
}

export default async function DriverMergePage({
  searchParams,
}: {
  searchParams: Promise<{ primary?: string; duplicate?: string }>
}) {
  const { primary: primaryId, duplicate: duplicateId } = await searchParams
  const admin = createAdminClient()

  let primaryDriver: DriverRecord | null = null
  let duplicateDriver: DriverRecord | null = null

  if (primaryId) {
    const { data } = await admin
      .from('drivers')
      .select('id, first_name, last_name, city, state, is_claimed, is_active, career_starts, career_wins, cars(car_number, is_primary)')
      .eq('id', primaryId)
      .single()
    if (data) {
      type CarShape = { car_number: string | null; is_primary: boolean | null }
      const carsRaw = (data as unknown as { cars: CarShape | CarShape[] | null }).cars
      const carsArr: CarShape[] = Array.isArray(carsRaw) ? carsRaw : carsRaw ? [carsRaw] : []
      const primaryCar = carsArr.find(c => c.is_primary) ?? carsArr[0] ?? null
      primaryDriver = { ...data as unknown as DriverRecord, carNumber: primaryCar?.car_number ?? null }
    }
  }

  if (duplicateId) {
    const { data } = await admin
      .from('drivers')
      .select('id, first_name, last_name, city, state, is_claimed, is_active, career_starts, career_wins, cars(car_number, is_primary)')
      .eq('id', duplicateId)
      .single()
    if (data) {
      type CarShape = { car_number: string | null; is_primary: boolean | null }
      const carsRaw = (data as unknown as { cars: CarShape | CarShape[] | null }).cars
      const carsArr: CarShape[] = Array.isArray(carsRaw) ? carsRaw : carsRaw ? [carsRaw] : []
      const primaryCar = carsArr.find(c => c.is_primary) ?? carsArr[0] ?? null
      duplicateDriver = { ...data as unknown as DriverRecord, carNumber: primaryCar?.car_number ?? null }
    }
  }

  // Build suspected duplicates list
  const { data: allDrivers } = await admin
    .from('drivers')
    .select('id, first_name, last_name, city, state, is_claimed, is_active, career_starts, career_wins, cars(car_number, is_primary)')
    .eq('is_active', true)
    .order('first_name')

  type CarShape = { car_number: string | null; is_primary: boolean | null }
  type DriverRaw = {
    id: string
    first_name: string | null
    last_name: string | null
    city: string | null
    state: string | null
    is_claimed: boolean | null
    is_active: boolean
    career_starts: number | null
    career_wins: number | null
    cars: CarShape | CarShape[] | null
  }

  const driverList: DriverRecord[] = (allDrivers ?? []).map(d => {
    const typed = d as unknown as DriverRaw
    const carsArr: CarShape[] = Array.isArray(typed.cars) ? typed.cars : typed.cars ? [typed.cars] : []
    const primaryCar = carsArr.find(c => c.is_primary) ?? carsArr[0] ?? null
    return {
      id: typed.id,
      first_name: typed.first_name,
      last_name: typed.last_name,
      city: typed.city,
      state: typed.state,
      is_claimed: typed.is_claimed,
      is_active: typed.is_active,
      career_starts: typed.career_starts,
      career_wins: typed.career_wins,
      carNumber: primaryCar?.car_number ?? null,
    }
  })

  // Group by normalized name
  const nameGroups: Record<string, DriverRecord[]> = {}
  for (const d of driverList) {
    const key = `${(d.first_name ?? '').toLowerCase().trim()} ${(d.last_name ?? '').toLowerCase().trim()}`
    if (!nameGroups[key]) nameGroups[key] = []
    nameGroups[key].push(d)
  }

  const suspectedGroups: SuspectedGroup[] = Object.entries(nameGroups)
    .filter(([, drivers]) => drivers.length > 1)
    .map(([, drivers]) => ({
      name: `${drivers[0].first_name ?? ''} ${drivers[0].last_name ?? ''}`.trim() || 'Unknown',
      drivers,
    }))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="p-8 max-w-5xl space-y-8">
      <nav className="flex items-center gap-2 text-xs text-zinc-600">
        <Link href="/admin" className="hover:text-zinc-400">Admin</Link>
        <span>›</span>
        <Link href="/admin/drivers" className="hover:text-zinc-400">Drivers</Link>
        <span>›</span>
        <span className="text-zinc-400">Merge</span>
      </nav>

      <div>
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
        <h1 className="text-3xl font-black text-white tracking-tight">Merge Drivers</h1>
        <p className="text-zinc-500 text-sm mt-1">Combine duplicate driver records into one canonical entry</p>
      </div>

      <MergeClient
        primaryDriver={primaryDriver}
        duplicateDriver={duplicateDriver}
        suspectedGroups={suspectedGroups}
      />
    </div>
  )
}
