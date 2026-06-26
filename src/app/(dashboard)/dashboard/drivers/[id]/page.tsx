import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { formatDateShort, formatCurrency, getPositionSuffix } from '@/lib/utils'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { DriverEditPanel } from './driver-edit-panel'

const RACE_TYPE_LABEL: Record<string, string> = {
  heat: 'Heat Race',
  feature: 'Feature',
  qualifier: 'B-Main',
  practice: 'Practice / Hot Laps',
}

export default async function DriverProfilePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()

  const [driverRes, historyRes, carsRes, resultsRes] = await Promise.all([
    supabase.from('drivers').select('id, first_name, last_name, avatar_url, city, state, date_of_birth, is_claimed, bio').eq('id', id).single(),
    supabase.from('driver_track_history').select('events_started, wins, top5s, purse_paid_out').eq('driver_id', id).eq('tenant_id', activeTenantId).single(),
    supabase.from('cars').select('car_number, is_primary, is_active, color').eq('driver_id', id).eq('is_active', true),
    supabase
      .from('results')
      .select(`
        id,
        finishing_position,
        laps_completed:laps_complete,
        payout_amount,
        status,
        is_official,
        races (
          race_type,
          events (
            name,
            event_date
          )
        )
      `)
      .eq('driver_id', id)
      .eq('is_official', true)
      .order('created_at', { ascending: false })
      .limit(30),
  ])

  if (!driverRes.data) notFound()

  const driver = driverRes.data as Record<string, unknown>
  const history = historyRes.data
  const cars = carsRes.data ?? []
  const results = resultsRes.data ?? []

  const primaryCar = (cars.find((c) => c.is_primary) ?? cars[0] ?? null) as Record<string, unknown> | null
  const carColor = (primaryCar?.color as string | null) ?? '#ff5a1f'
  const initials = `${(driver.first_name as string)[0] ?? ''}${(driver.last_name as string)[0] ?? ''}`
  const location = [driver.city, driver.state].filter(Boolean).join(', ')

  const eventsStarted = (history?.events_started as number) ?? results.length
  const wins = (history?.wins as number) ?? results.filter((r) => r.finishing_position === 1).length
  const top5s = (history?.top5s as number) ?? results.filter((r) => r.finishing_position != null && r.finishing_position <= 5).length
  const pursePaidOut = (history?.purse_paid_out as number) ?? null

  return (
    <div className="p-8 max-w-4xl space-y-6">
      {/* Back */}
      <a href="/dashboard/drivers" className="text-sm text-zinc-500 hover:text-zinc-300 inline-block">
        ← Back to Drivers
      </a>

      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-5">
          {/* Car number badge — colored */}
          {primaryCar && (
            <div className="text-center flex-shrink-0">
              <p className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest">#</p>
              <p
                className="text-5xl font-black leading-none"
                style={{ color: carColor }}
              >
                {primaryCar.car_number as string}
              </p>
            </div>
          )}

          {/* Avatar */}
          <div className="w-16 h-16 rounded-full bg-zinc-800 border border-white/[0.08] flex items-center justify-center flex-shrink-0">
            {driver.avatar_url ? (
              <img src={driver.avatar_url as string} alt={initials} className="w-full h-full rounded-full object-cover" />
            ) : (
              <span className="text-2xl font-bold text-zinc-300">{initials}</span>
            )}
          </div>

          {/* Info */}
          <div>
            <h1 className="text-2xl font-black text-white">
              {driver.first_name as string} {driver.last_name as string}
            </h1>
            {location && <p className="text-zinc-500 mt-0.5">{location as string}</p>}
            {(driver.bio as string | null) && <p className="text-zinc-600 text-sm mt-1 max-w-sm">{driver.bio as string}</p>}
          </div>
        </div>

        {/* Edit button */}
        <DriverEditPanel
          driverId={id}
          initialFirstName={driver.first_name as string}
          initialLastName={driver.last_name as string}
          initialCity={(driver.city as string | null) ?? null}
          initialState={(driver.state as string | null) ?? null}
          initialBio={(driver.bio as string | null) ?? null}
          initialAvatarUrl={(driver.avatar_url as string | null) ?? null}
          initialColor={carColor}
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-5">
          <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Starts</p>
          <p className="text-3xl font-black text-white mt-1">{eventsStarted}</p>
        </div>
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-5">
          <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Wins</p>
          <p className="text-3xl font-black text-yellow-400 mt-1">{wins}</p>
        </div>
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-5">
          <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Top 5s</p>
          <p className="text-3xl font-black text-white mt-1">{top5s}</p>
        </div>
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-5">
          <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Earned</p>
          <p className="text-3xl font-black text-green-400 mt-1">
            {pursePaidOut != null ? formatCurrency(pursePaidOut) : '—'}
          </p>
        </div>
      </div>

      {/* Results table */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.06]">
          <h2 className="text-sm font-bold text-white">Race History</h2>
        </div>
        {results.length === 0 ? (
          <div className="px-6 py-12 text-center text-zinc-600 text-sm">No official results yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.04]">
                <th className="text-left px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider">Event</th>
                <th className="text-left px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider w-24">Race</th>
                <th className="text-right px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider w-16">Pos</th>
                <th className="text-right px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider w-16">Laps</th>
                <th className="text-right px-6 py-2.5 text-xs font-medium text-zinc-600 uppercase tracking-wider w-20">Payout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.03]">
              {results.map((result) => {
                const rawRace = result.races as
                  | { race_type: string; events: { name: string; event_date: string } | { name: string; event_date: string }[] | null }
                  | { race_type: string; events: { name: string; event_date: string } | { name: string; event_date: string }[] | null }[]
                  | null
                const race = Array.isArray(rawRace) ? rawRace[0] ?? null : rawRace
                const rawEvent = race?.events ?? null
                const event = Array.isArray(rawEvent) ? rawEvent[0] ?? null : rawEvent
                const isWin = result.finishing_position === 1

                return (
                  <tr key={result.id} className={isWin ? 'bg-yellow-950/10' : ''}>
                    <td className="px-6 py-3">
                      <p className="text-white font-semibold">{event?.name ?? '—'}</p>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        {event?.event_date ? formatDateShort(event.event_date) : ''}
                      </p>
                    </td>
                    <td className="px-6 py-3 text-zinc-500 text-xs">
                      {race ? (RACE_TYPE_LABEL[race.race_type] ?? race.race_type) : '—'}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <span className={`font-bold ${isWin ? 'text-yellow-400' : result.finishing_position && result.finishing_position <= 3 ? 'text-white' : 'text-zinc-500'}`}>
                        {result.finishing_position
                          ? getPositionSuffix(result.finishing_position)
                          : (result.status as string).toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right text-zinc-500">
                      {(result.laps_completed as number) ?? '—'}
                    </td>
                    <td className="px-6 py-3 text-right text-green-400 font-semibold">
                      {result.payout_amount != null ? `$${Number(result.payout_amount).toFixed(0)}` : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
