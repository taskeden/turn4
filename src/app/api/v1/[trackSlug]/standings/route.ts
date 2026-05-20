import { NextResponse, type NextRequest } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ trackSlug: string }> },
) {
  const { trackSlug } = await params
  const supabase = createServiceClient()

  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name, slug')
    .eq('slug', trackSlug)
    .eq('is_active', true)
    .single()

  if (!tenant) {
    return NextResponse.json({ error: 'Track not found' }, { status: 404 })
  }

  // Active series for this tenant
  const { data: series } = await supabase
    .from('series')
    .select('id, name, year')
    .eq('tenant_id', tenant.id)
    .eq('is_active', true)
    .order('year', { ascending: false })
    .limit(1)
    .single()

  if (!series) {
    return NextResponse.json({
      track: tenant.name,
      slug: tenant.slug,
      season: null,
      classes: [],
    })
  }

  // Points programs → standings for this series
  const { data: programs } = await supabase
    .from('points_programs')
    .select(`
      id, name,
      classes(id, name, sort_order),
      points_standings(
        id, points, wins, top_fives, starts, position,
        drivers(id, first_name, last_name)
      )
    `)
    .eq('series_id', series.id)

  type RawDriver = { id: string; first_name: string; last_name: string }
  type RawStanding = {
    id: string; points: number; wins: number; top_fives: number; starts: number; position: number | null
    drivers: RawDriver | null
  }
  type RawProgram = {
    id: string; name: string
    classes: { id: string; name: string; sort_order: number }[] | null
    points_standings: RawStanding[]
  }

  // Fetch car numbers for drivers in these standings
  const allDriverIds = new Set<string>()
  for (const prog of (programs ?? []) as unknown as RawProgram[]) {
    for (const s of prog.points_standings ?? []) {
      if (s.drivers?.id) allDriverIds.add(s.drivers.id)
    }
  }

  const { data: cars } = allDriverIds.size > 0
    ? await supabase.from('cars').select('driver_id, number').in('driver_id', [...allDriverIds]).eq('is_active', true)
    : { data: [] }

  const carMap = new Map<string, string>()
  for (const car of cars ?? []) carMap.set(car.driver_id, car.number)

  const classes = ((programs ?? []) as unknown as RawProgram[])
    .sort((a, b) => {
      const ao = a.classes?.[0]?.sort_order ?? 99
      const bo = b.classes?.[0]?.sort_order ?? 99
      return ao - bo
    })
    .map(prog => {
      const standings = [...(prog.points_standings ?? [])]
        .sort((a, b) => {
          if (a.position !== null && b.position !== null) return a.position - b.position
          return b.points - a.points
        })
        .map((s, idx) => ({
          position: s.position ?? idx + 1,
          driver_id: s.drivers?.id ?? null,
          name: s.drivers
            ? [s.drivers.first_name, s.drivers.last_name].filter(Boolean).join(' ')
            : 'Unknown',
          number: s.drivers?.id ? (carMap.get(s.drivers.id) ?? null) : null,
          points: s.points,
          wins: s.wins,
          top_fives: s.top_fives,
          starts: s.starts,
        }))

      return {
        class: prog.classes?.[0]?.name ?? prog.name,
        program_id: prog.id,
        standings,
      }
    })

  return NextResponse.json(
    {
      track: tenant.name,
      slug: tenant.slug,
      season: series.year,
      series: series.name,
      updated_at: new Date().toISOString(),
      classes,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        'Access-Control-Allow-Origin': '*',
      },
    },
  )
}
