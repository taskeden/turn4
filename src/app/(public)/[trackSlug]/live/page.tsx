import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import LiveLeaderboard from './live-leaderboard'

export const metadata: Metadata = {
  title: 'Live Race — Turn4',
  description: 'Live race results. Follow the running order in real time.',
}

export default async function LivePage({
  params,
}: {
  params: Promise<{ trackSlug: string }>
}) {
  const { trackSlug } = await params
  const admin = createAdminClient()

  const { data: tenant } = await admin
    .from('tenants')
    .select('id, name, slug')
    .eq('slug', trackSlug)
    .eq('is_active', true)
    .single()

  if (!tenant) notFound()

  const tenantId = tenant.id as string

  const { data: liveEvent } = await admin
    .from('events')
    .select('id, name')
    .eq('tenant_id', tenantId)
    .eq('status', 'in_progress')
    .maybeSingle()

  let initialRace: {
    eventName: string
    type: string | null
    lap: number
    total: number
    entries: { pos: number; driverName: string; carNumber: string; carColor: string }[]
  } | null = null

  if (liveEvent) {
    const { data: races } = await admin
      .from('races')
      .select('id, race_type, laps_completed:laps_complete, scheduled_laps:laps_scheduled, lineups(starting_position, car_number, drivers(first_name, last_name, cars(car_number, color, is_primary)))')
      .eq('event_id', liveEvent.id)
      .eq('status', 'in_progress')
      .order('created_at', { ascending: false })
      .limit(1)

    const race = races?.[0]
    if (race) {
      type LineupRow = {
        starting_position: number
        car_number: string | null
        drivers: { first_name: string; last_name: string; cars: { car_number: string; color: string | null; is_primary: boolean }[] } | null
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
      initialRace = {
        eventName: liveEvent.name as string,
        type: race.race_type as string,
        lap: (race.laps_completed as number) ?? 0,
        total: (race.scheduled_laps as number) ?? 0,
        entries,
      }
    } else {
      initialRace = { eventName: liveEvent.name as string, type: null, lap: 0, total: 0, entries: [] }
    }
  }

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">
      <header className="border-b border-white/[0.05] bg-[#1A1A1A]/95 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-sm font-black text-white">{tenant.name as string}</h1>
            <p className="text-[11px] text-zinc-500">Live Leaderboard</p>
          </div>
          <a href={`/${trackSlug}`} className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
            ← Track Page
          </a>
        </div>
      </header>

      <LiveLeaderboard
        tenantId={tenantId}
        tenantName={tenant.name as string}
        tenantSlug={trackSlug}
        initialRace={initialRace}
      />
    </div>
  )
}
