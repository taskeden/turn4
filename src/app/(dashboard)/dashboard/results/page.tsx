import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { ResultsClient } from './results-client'
import Link from 'next/link'

interface ResultRow {
  id: string
  finishing_position: number | null
  points_earned: number | null
  is_official: boolean
  status: string | null
  driverName: string
  carNumber: string | null
  carColor: string | null
  raceType: string
  raceLabel: string
}

const RACE_LABEL: Record<string, string> = {
  feature: 'Feature Race',
  b_main: 'B-Main',
  heat: 'Heat Race',
  heat_1: 'Heat Race 1',
  heat_2: 'Heat Race 2',
  heat_3: 'Heat Race 3',
}

export default async function ResultsCorrectionPage() {
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()

  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - 6)

  const { data: eventsRaw } = await supabase
    .from('events')
    .select('id, name, event_date')
    .eq('tenant_id', activeTenantId)
    .eq('status', 'completed')
    .gte('event_date', cutoff.toISOString().slice(0, 10))
    .order('event_date', { ascending: false })
    .limit(20)

  const events = (eventsRaw ?? []).map(e => ({
    id: e.id as string,
    name: e.name as string,
    event_date: e.event_date as string,
  }))

  const resultsByEvent: Record<string, ResultRow[]> = {}

  if (events.length > 0) {
    const eventIds = events.map(e => e.id)

    const { data: races } = await supabase
      .from('races')
      .select('id, race_type, event_id')
      .in('event_id', eventIds)

    const raceMap = new Map<string, { type: string; eventId: string }>()
    for (const race of races ?? []) {
      raceMap.set(race.id as string, {
        type: race.race_type as string,
        eventId: race.event_id as string,
      })
    }

    const { data: resultsRaw } = await supabase
      .from('results')
      .select('id, finishing_position, points_earned, is_official, status, driver_id, race_id, event_id')
      .in('event_id', eventIds)
      .eq('tenant_id', activeTenantId)

    const driverIds = [...new Set((resultsRaw ?? []).map(r => r.driver_id as string).filter(Boolean))]

    const [driversResult, carsResult] = await Promise.all([
      driverIds.length > 0
        ? supabase.from('drivers').select('id, first_name, last_name').in('id', driverIds)
        : { data: [] },
      driverIds.length > 0
        ? supabase.from('cars').select('driver_id, car_number, color').in('driver_id', driverIds).eq('is_primary', true)
        : { data: [] },
    ])

    const driverNameMap = new Map<string, string>()
    for (const d of driversResult.data ?? []) {
      driverNameMap.set(d.id as string, `${d.first_name} ${d.last_name}`)
    }

    const carMap = new Map<string, { number: string; color: string }>()
    for (const c of carsResult.data ?? []) {
      if (c.driver_id) carMap.set(c.driver_id as string, { number: c.car_number as string, color: (c.color as string | null) ?? '#666' })
    }

    for (const event of events) {
      resultsByEvent[event.id] = []
    }

    for (const r of resultsRaw ?? []) {
      const eventId = r.event_id as string
      const raceInfo = raceMap.get(r.race_id as string)
      const raceType = raceInfo?.type ?? 'unknown'
      const driverId = r.driver_id as string
      const car = carMap.get(driverId)
      const row: ResultRow = {
        id: r.id as string,
        finishing_position: (r.finishing_position as number | null) ?? null,
        points_earned: (r.points_earned as number | null) ?? null,
        is_official: !!(r.is_official),
        status: (r.status as string | null) ?? null,
        driverName: driverNameMap.get(driverId) ?? 'Unknown',
        carNumber: car?.number ?? null,
        carColor: car?.color ?? null,
        raceType,
        raceLabel: RACE_LABEL[raceType] ?? raceType.replace(/_/g, ' '),
      }
      if (resultsByEvent[eventId]) resultsByEvent[eventId].push(row)
    }
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Results</h1>
          <p className="text-zinc-500 text-sm mt-1">
            Correct finishing positions, points, and mark results official.
          </p>
        </div>
        <Link
          href="/points"
          className="text-xs font-bold text-[#E8651A] hover:text-white transition-colors flex-shrink-0"
        >
          View Standings →
        </Link>
      </div>

      <ResultsClient events={events} resultsByEvent={resultsByEvent} />
    </div>
  )
}
