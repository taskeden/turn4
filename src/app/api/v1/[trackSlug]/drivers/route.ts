import { NextResponse, type NextRequest } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ trackSlug: string }> },
) {
  const { trackSlug } = await params
  const supabase = createServiceClient()

  // Resolve tenant
  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name, slug')
    .eq('slug', trackSlug)
    .eq('is_active', true)
    .single()

  if (!tenant) {
    return NextResponse.json({ error: 'Track not found' }, { status: 404 })
  }

  // Get all drivers that have entries at this track (via events → entries → drivers)
  // Also fetch their car numbers from the cars table
  const { data: cars } = await supabase
    .from('cars')
    .select('number, is_active, drivers(id, first_name, last_name, state, is_active)')
    .eq('is_active', true)

  // Get class info via entries at this tenant's events
  const { data: entries } = await supabase
    .from('entries')
    .select('driver_id, car_number, event_classes(class_id, classes(name))')
    .in(
      'event_id',
      (
        await supabase
          .from('events')
          .select('id')
          .eq('tenant_id', tenant.id)
      ).data?.map((e: { id: string }) => e.id) ?? [],
    )

  // Build driver→class map from entries
  const driverClassMap = new Map<string, string>()
  for (const entry of entries ?? []) {
    if (!entry.driver_id) continue
    const ec = entry.event_classes as unknown as { classes: { name: string } | null } | null
    if (ec?.classes?.name) driverClassMap.set(entry.driver_id, ec.classes.name)
  }

  // Deduplicate and format
  const seen = new Set<string>()
  const drivers = []
  for (const car of cars ?? []) {
    const driver = car.drivers as unknown as {
      id: string; first_name: string; last_name: string; state: string | null; is_active: boolean
    } | null
    if (!driver || seen.has(driver.id)) continue
    seen.add(driver.id)
    drivers.push({
      id: driver.id,
      number: car.number,
      first_name: driver.first_name,
      last_name: driver.last_name,
      display_name: [driver.first_name, driver.last_name].filter(Boolean).join(' '),
      state: driver.state,
      class: driverClassMap.get(driver.id) ?? null,
      is_active: driver.is_active,
    })
  }

  drivers.sort((a, b) => a.display_name.localeCompare(b.display_name))

  return NextResponse.json(
    { track: tenant.name, slug: tenant.slug, drivers },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        'Access-Control-Allow-Origin': '*',
      },
    },
  )
}
