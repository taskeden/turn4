import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { PointsTable } from './points-table'
import { SeasonSetupButton } from './season-setup'
import { RecalculateButton } from './recalculate-button'

function buildNarrative(standingsWithData: {
  position: number
  points_total: number
  points_behind_leader: number
  events_started: number
  driver_name: string
  car_number: string
}[], completedRounds: number, totalRounds: number, className: string): string | null {
  if (standingsWithData.length === 0) return null
  const leader = standingsWithData[0]
  const second = standingsWithData[1]
  const year = new Date().getFullYear()
  const roundsLeft = totalRounds - completedRounds

  let narrative = `After Round ${completedRounds}, `
  if (leader.car_number && leader.car_number !== '?') {
    narrative += `Car #${leader.car_number} `
  }
  narrative += `${leader.driver_name} leads the ${year} ${className} Championship with ${leader.points_total} points.`

  if (second && second.points_behind_leader > 0) {
    narrative += ` ${second.driver_name} is just ${second.points_behind_leader} point${second.points_behind_leader !== 1 ? 's' : ''} back`
    if (roundsLeft > 0) {
      narrative += ` with ${roundsLeft} round${roundsLeft !== 1 ? 's' : ''} remaining.`
    } else {
      narrative += '.'
    }
  }

  return narrative
}

export default async function PointsPage() {
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()
  const year = new Date().getFullYear()

  const [standingsResult, seriesResult, completedEventsResult, tenantResult, classesResult] = await Promise.all([
    supabase
      .from('points_standings')
      .select('*')
      .eq('tenant_id', activeTenantId)
      .order('position', { ascending: true }),
    supabase
      .from('series')
      .select('id, name, year, description, total_rounds, points_programs(id, class_id, classes(name), points_structure)')
      .eq('tenant_id', activeTenantId)
      .eq('year', year)
      .eq('is_active', true)
      .limit(1)
      .maybeSingle(),
    supabase
      .from('events')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', activeTenantId)
      .eq('status', 'completed')
      .gte('event_date', `${year}-01-01`),
    supabase
      .from('tenants')
      .select('name')
      .eq('id', activeTenantId)
      .single(),
    supabase
      .from('classes')
      .select('id, name')
      .eq('tenant_id', activeTenantId)
      .order('sort_order', { ascending: true }),
  ])

  const standings = standingsResult.data
  if (standingsResult.error) console.error('standings error:', standingsResult.error)

  const series = seriesResult.data
  const completedRounds = completedEventsResult.count ?? 0
  const totalRounds = (series?.total_rounds as number | null) ?? completedRounds + 4
  const tenantName = (tenantResult.data?.name as string | null) ?? ''
  const classes = (classesResult.data ?? []) as { id: string; name: string }[]

  // Get class name from first points program
  const programs = (series?.points_programs as unknown[]) ?? []
  const firstProgram = programs[0] as { id: string; classes: { name: string } | null; points_structure?: Record<string, number> | null } | undefined
  const className = firstProgram?.classes?.name ?? 'Championship'

  // Build existing season data for the setup modal
  const existingSeason = series ? {
    id: series.id as string,
    name: series.name as string,
    year: series.year as number,
    total_rounds: (series.total_rounds as number | null) ?? null,
    description: (series.description as string | null) ?? null,
    classId: firstProgram ? (firstProgram as Record<string, unknown>).class_id as string ?? null : null,
    points_structure: firstProgram?.points_structure ?? null,
  } : null

  const driverIds = standings?.map(s => (s as Record<string, unknown>).driver_id as string) ?? []

  const [driversResult, carsResult] = driverIds.length > 0
    ? await Promise.all([
        supabase
          .from('drivers')
          .select('id, first_name, last_name, avatar_url, number_graphic_url')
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
      number_graphic_url: (driver?.number_graphic_url as string) ?? null,
      car_number: (car?.car_number as string) ?? '?',
      car_color: (car?.color as string) ?? '#666666',
    }
  })

  const narrative = completedRounds > 0
    ? buildNarrative(standingsWithData, completedRounds, totalRounds, className)
    : null

  return (
    <div className="p-6 md:p-8 max-w-5xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Points Standings</h1>
          <p className="text-zinc-500 text-sm mt-1">{year} season — {className}</p>
        </div>
        <div className="flex items-center gap-2">
          {series && <RecalculateButton />}
          <SeasonSetupButton classes={classes} existing={existingSeason} year={year} />
        </div>
      </div>

      {narrative && (
        <div className="bg-zinc-900/50 border border-[#ff5a1f]/20 rounded-2xl px-6 py-4">
          <p className="text-[10px] font-bold text-[#ff5a1f]/60 uppercase tracking-widest mb-1">Season Narrative</p>
          <p className="text-sm font-semibold text-zinc-200 leading-relaxed">{narrative}</p>
        </div>
      )}

      {!series && standingsWithData.length === 0 ? (
        <div className="border border-dashed border-zinc-700 rounded-2xl px-8 py-16 text-center">
          <div className="text-4xl mb-3">🏁</div>
          <h3 className="text-lg font-bold text-white mb-1">No season configured</h3>
          <p className="text-zinc-500 text-sm mb-5 max-w-sm mx-auto">Set up your championship series to start tracking points. Once configured, standings update automatically after each event.</p>
          <SeasonSetupButton classes={classes} existing={null} year={year} />
        </div>
      ) : (
        <PointsTable
          standings={standingsWithData}
          className={className}
          completedRounds={completedRounds}
          totalRounds={totalRounds}
          tenantName={tenantName}
          year={year}
        />
      )}
    </div>
  )
}
