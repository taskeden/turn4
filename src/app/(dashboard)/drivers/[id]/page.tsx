import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { formatDateShort, formatLapTime } from '@/lib/utils'
import type { Driver, Car, Result } from '@/types/database'

type ResultWithRace = Result & {
  races: { race_type: string; race_status: string; events: { name: string; event_date: string } | null } | null
}

export default async function DriverProfilePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [driverRes, carsRes, resultsRes] = await Promise.all([
    supabase.from('drivers').select('*').eq('id', id).single(),
    supabase.from('cars').select('*').eq('driver_id', id).eq('is_active', true),
    supabase
      .from('results')
      .select('*, races(race_type, race_status, events(name, event_date))')
      .eq('driver_id', id)
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  if (!driverRes.data) notFound()

  const driver = driverRes.data as Driver
  const cars = (carsRes.data as Car[] | null) ?? []
  const results = (resultsRes.data as ResultWithRace[] | null) ?? []

  const wins = results.filter(r => r.finishing_position === 1).length
  const top5s = results.filter(r => r.finishing_position != null && r.finishing_position <= 5).length

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-6">
        <a href="/dashboard/drivers" className="text-sm text-zinc-500 hover:text-zinc-300 mb-2 inline-block">
          &larr; Back to Drivers
        </a>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center">
            <span className="text-xl font-bold text-zinc-300">
              {driver.first_name[0]}{driver.last_name[0]}
            </span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">
              {driver.first_name} {driver.last_name}
            </h1>
            {driver.hometown && (
              <p className="text-zinc-400 mt-0.5">
                {driver.hometown}{driver.state ? `, ${driver.state}` : ''}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <p className="text-sm text-zinc-400">Total Starts</p>
          <p className="text-3xl font-bold text-white mt-1">{results.length}</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <p className="text-sm text-zinc-400">Wins</p>
          <p className="text-3xl font-bold text-yellow-400 mt-1">{wins}</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <p className="text-sm text-zinc-400">Top 5s</p>
          <p className="text-3xl font-bold text-zinc-300 mt-1">{top5s}</p>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800">
          <h2 className="text-base font-semibold text-white">Recent Results</h2>
        </div>
        {results.length === 0 ? (
          <div className="px-6 py-10 text-center text-zinc-500 text-sm">No results yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Event</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Finish</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Best Lap</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Laps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {results.map((result) => (
                <tr key={result.id}>
                  <td className="px-6 py-3">
                    <p className="text-white font-medium">{result.races?.events?.name ?? '—'}</p>
                    <p className="text-xs text-zinc-500">
                      {result.races?.events?.event_date
                        ? formatDateShort(result.races.events.event_date)
                        : ''}
                    </p>
                  </td>
                  <td className="px-6 py-3">
                    <span className={`font-bold ${result.finishing_position === 1 ? 'text-yellow-400' : 'text-zinc-300'}`}>
                      {result.finishing_position ?? result.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-zinc-300 font-mono">
                    {result.best_lap ? formatLapTime(Number(result.best_lap)) : '—'}
                  </td>
                  <td className="px-6 py-3 text-zinc-400">{result.laps_completed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
