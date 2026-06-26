import { createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ tenantId: string }> }
) {
  const { tenantId } = await params
  const admin = createAdminClient()

  const { data: liveEvent } = await admin
    .from('events')
    .select('id, name')
    .eq('tenant_id', tenantId)
    .eq('status', 'in_progress')
    .maybeSingle()

  if (!liveEvent) {
    return NextResponse.json({ race: null })
  }

  const { data: races } = await admin
    .from('races')
    .select('id, race_type, laps_completed:laps_complete, scheduled_laps:laps_scheduled, lineups(starting_position, car_number, drivers(first_name, last_name, cars(car_number, color, is_primary)))')
    .eq('event_id', liveEvent.id)
    .eq('status', 'in_progress')
    .order('created_at', { ascending: false })
    .limit(1)

  const race = races?.[0]
  if (!race) {
    return NextResponse.json({
      race: {
        eventName: liveEvent.name as string,
        type: null,
        lap: 0,
        total: 0,
        entries: [],
      },
    })
  }

  type LineupRow = {
    starting_position: number
    car_number: string | null
    drivers: {
      first_name: string
      last_name: string
      cars: { car_number: string; color: string | null; is_primary: boolean }[]
    } | null
  }

  const entries = ((race.lineups ?? []) as unknown as LineupRow[])
    .sort((a, b) => a.starting_position - b.starting_position)
    .map(l => {
      const cars = l.drivers?.cars ?? []
      const car = cars.find(c => c.is_primary) ?? cars[0]
      return {
        pos: l.starting_position,
        driverName: l.drivers ? `${l.drivers.first_name} ${l.drivers.last_name}` : 'Unknown',
        carNumber: car?.car_number ?? l.car_number ?? '?',
        carColor: car?.color ?? '#ff5a1f',
      }
    })

  return NextResponse.json({
    race: {
      eventName: liveEvent.name as string,
      type: race.race_type as string,
      lap: (race.laps_completed as number) ?? 0,
      total: (race.scheduled_laps as number) ?? 0,
      entries,
    },
  })
}
