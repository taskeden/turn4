import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { formatDateShort, formatLapTime, getPositionSuffix } from '@/lib/utils'

export default async function PublicDriverPage({
  params,
}: {
  params: Promise<{ trackSlug: string; driverId: string }>
}) {
  const { trackSlug, driverId } = await params
  const supabase = createAdminClient()

  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name')
    .eq('slug', trackSlug)
    .single()

  if (!tenant) notFound()

  const { data: driver } = await supabase
    .from('drivers')
    .select('*')
    .eq('id', driverId)
    .single()

  if (!driver) notFound()

  const { data: results } = await supabase
    .from('results')
    .select('*, races(race_type, events(name, event_date, tenant_id))')
    .eq('driver_id', driverId)
    .order('created_at', { ascending: false })
    .limit(20)

  const trackResults = (results ?? []).filter(
    // @ts-ignore
    r => r.races?.events?.tenant_id === tenant.id
  )

  const wins = trackResults.filter(r => r.finishing_position === 1).length

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <header className="border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <a href={`/${trackSlug}`} className="text-sm text-zinc-500 hover:text-zinc-300">
            &larr; {tenant.name}
          </a>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center gap-5 mb-8">
          <div className="w-16 h-16 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-2xl font-bold text-zinc-300">
            {driver.first_name[0]}{driver.last_name[0]}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{driver.first_name} {driver.last_name}</h1>
            {driver.hometown && (
              <p className="text-zinc-400 mt-0.5">
                {driver.hometown}{driver.state ? `, ${driver.state}` : ''}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <p className="text-sm text-zinc-400">Starts at {tenant.name}</p>
            <p className="text-3xl font-bold text-white mt-1">{trackResults.length}</p>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <p className="text-sm text-zinc-400">Wins</p>
            <p className="text-3xl font-bold text-yellow-400 mt-1">{wins}</p>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <p className="text-sm text-zinc-400">Top 5s</p>
            <p className="text-3xl font-bold text-zinc-300 mt-1">
              {trackResults.filter(r => r.finishing_position != null && r.finishing_position <= 5).length}
            </p>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-800">
            <h2 className="text-base font-semibold">Results at {tenant.name}</h2>
          </div>
          {trackResults.length === 0 ? (
            <div className="px-6 py-10 text-center text-zinc-500 text-sm">No results yet.</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Event</th>
                  <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Finish</th>
                  <th className="text-right px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Best Lap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {trackResults.map((result) => (
                  <tr key={result.id}>
                    <td className="px-6 py-3">
                      <p className="text-white font-medium">
                        {/* @ts-ignore */}
                        {result.races?.events?.name ?? '—'}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {/* @ts-ignore */}
                        {result.races?.events?.event_date ? formatDateShort(result.races.events.event_date) : ''}
                      </p>
                    </td>
                    <td className="px-6 py-3 text-right font-bold">
                      <span className={result.finishing_position === 1 ? 'text-yellow-400' : 'text-zinc-300'}>
                        {result.finishing_position ? getPositionSuffix(result.finishing_position) : result.status}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-zinc-300">
                      {result.best_lap ? formatLapTime(Number(result.best_lap)) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  )
}
