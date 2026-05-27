import { createAdminClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import DriversSearch from './drivers-search'

export const metadata: Metadata = {
  title: 'Drivers — Turn4',
  description: 'Browse every driver in the Turn4 network. Find career stats, race history, and standings for any driver.',
}

export const revalidate = 60

export default async function DriversPage() {
  const supabase = createAdminClient()

  const { data: drivers } = await supabase
    .from('drivers')
    .select('id, first_name, last_name, city, state, avatar_url, hometown')
    .eq('is_active', true)
    .order('last_name')

  const driverIds = (drivers ?? []).map(d => d.id as string)

  const [carsRes, historyRes] = await Promise.all([
    driverIds.length > 0
      ? supabase
          .from('cars')
          .select('driver_id, car_number, color')
          .in('driver_id', driverIds)
          .eq('is_primary', true)
      : Promise.resolve({ data: [] as { driver_id: string; car_number: string; color: string | null }[] }),
    driverIds.length > 0
      ? supabase
          .from('driver_track_history')
          .select('driver_id, events_started, wins')
          .in('driver_id', driverIds)
      : Promise.resolve({ data: [] as { driver_id: string; events_started: number | null; wins: number | null }[] }),
  ])

  const carByDriver: Record<string, { number: string; color: string }> = {}
  for (const car of carsRes.data ?? []) {
    carByDriver[car.driver_id as string] = {
      number: car.car_number as string,
      color: (car.color as string | null) ?? '#E8651A',
    }
  }

  const statsByDriver: Record<string, { starts: number; wins: number }> = {}
  for (const h of historyRes.data ?? []) {
    const did = h.driver_id as string
    if (!statsByDriver[did]) statsByDriver[did] = { starts: 0, wins: 0 }
    statsByDriver[did].starts += (h.events_started as number | null) ?? 0
    statsByDriver[did].wins += (h.wins as number | null) ?? 0
  }

  const driversWithData = (drivers ?? []).map(d => ({
    id: d.id as string,
    firstName: d.first_name as string,
    lastName: d.last_name as string,
    city: (d.city as string | null) ?? (d.hometown as string | null),
    state: d.state as string | null,
    avatarUrl: d.avatar_url as string | null,
    carNumber: carByDriver[d.id as string]?.number ?? '?',
    carColor: carByDriver[d.id as string]?.color ?? '#E8651A',
    starts: statsByDriver[d.id as string]?.starts ?? 0,
    wins: statsByDriver[d.id as string]?.wins ?? 0,
  }))

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">
      <header className="border-b border-white/[0.05] bg-[#1A1A1A]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-5 h-14 flex items-center justify-between gap-6">
          <a href="/" className="flex items-center gap-2 flex-shrink-0">
            <div className="w-7 h-7 rounded-lg bg-[#E8651A] flex items-center justify-center">
              <span className="text-black font-black text-[11px] tracking-tight">T4</span>
            </div>
            <span className="font-black text-white tracking-tight text-sm">TURN4</span>
          </a>
          <nav className="hidden sm:flex items-center gap-6 text-sm text-zinc-500">
            <a href="/tracks" className="hover:text-white transition-colors">Tracks</a>
            <a href="/drivers" className="text-white font-semibold transition-colors">Drivers</a>
            <a href="/results" className="hover:text-white transition-colors">Results</a>
            <a href="/drivers/compare" className="hover:text-white transition-colors">Head-to-Head</a>
          </nav>
          <a
            href="/login"
            className="text-xs font-bold text-zinc-400 hover:text-white border border-zinc-700 hover:border-zinc-500 px-4 py-1.5 rounded-lg transition-colors flex-shrink-0"
          >
            Sign In
          </a>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 py-12">
        <div className="mb-10">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2">Network</p>
          <h1 className="text-4xl font-black text-white mb-3">Drivers of Turn4</h1>
          <p className="text-zinc-500 text-sm">
            {driversWithData.length} {driversWithData.length === 1 ? 'driver' : 'drivers'} — career stats, results, and standings
          </p>
        </div>

        <DriversSearch drivers={driversWithData} />
      </main>

      <footer className="border-t border-white/[0.05] py-8 px-5 text-center mt-12">
        <a href="/" className="text-[11px] text-zinc-700 hover:text-zinc-400 transition-colors">
          Powered by <span className="font-bold text-[#E8651A]">Turn4</span>
        </a>
      </footer>
    </div>
  )
}
