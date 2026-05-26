import { createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = (searchParams.get('q') ?? '').trim()

  if (q.length < 2) {
    return NextResponse.json({ tracks: [], drivers: [] })
  }

  const admin = createAdminClient()

  const [tracksRes, driversRes] = await Promise.all([
    admin
      .from('tenants')
      .select('id, name, city, state, slug')
      .eq('is_active', true)
      .or(`name.ilike.%${q}%,city.ilike.%${q}%`)
      .limit(5),
    admin
      .from('drivers')
      .select('id, first_name, last_name, cars(car_number, color, is_primary)')
      .eq('is_active', true)
      .or(`first_name.ilike.%${q}%,last_name.ilike.%${q}%`)
      .limit(8),
  ])

  const tracks = (tracksRes.data ?? []).map(t => ({
    id: t.id as string,
    name: t.name as string,
    city: t.city as string | null,
    state: t.state as string | null,
    slug: t.slug as string,
  }))

  // For drivers, get their home track separately
  const driverIds = (driversRes.data ?? []).map(d => d.id as string)
  const historyRes = driverIds.length > 0
    ? await admin
        .from('driver_track_history')
        .select('driver_id, tenant_id, tenants(name, slug)')
        .in('driver_id', driverIds)
    : { data: [] }

  const trackByDriver: Record<string, { name: string; slug: string }> = {}
  for (const h of historyRes.data ?? []) {
    const did = h.driver_id as string
    if (!trackByDriver[did]) {
      const t = h.tenants as unknown as { name: string; slug: string } | null
      if (t) trackByDriver[did] = t
    }
  }

  const drivers = (driversRes.data ?? []).map(d => {
    const raw = d as unknown as {
      id: string
      first_name: string
      last_name: string
      cars?: { car_number: string; color: string | null; is_primary: boolean }[]
    }
    const cars = raw.cars ?? []
    const car = cars.find(c => c.is_primary) ?? cars[0]
    const track = trackByDriver[raw.id]
    return {
      id: raw.id,
      name: `${raw.first_name} ${raw.last_name}`,
      carNumber: car?.car_number ?? null,
      carColor: car?.color ?? '#22C55E',
      trackName: track?.name ?? null,
      trackSlug: track?.slug ?? null,
    }
  })

  return NextResponse.json({ tracks, drivers })
}
