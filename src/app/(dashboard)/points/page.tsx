import { createAdminClient } from '@/lib/supabase/server'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'

export default async function PointsPage() {
  const supabase = createAdminClient()

  const { data: series } = await supabase
    .from('series')
    .select('*, points_programs(*, classes(name), points_standings(*, drivers(first_name, last_name)))')
    .eq('tenant_id', THE_HANDLE_TENANT_ID)
    .eq('is_active', true)
    .order('year', { ascending: false })

  const allSeries = series ?? []

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Points Standings</h1>
          <p className="text-zinc-400 mt-1">Season points for all active classes</p>
        </div>
      </div>

      {allSeries.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-6 py-16 text-center">
          <p className="text-zinc-500 text-sm">No active points series. Create a series to track season standings.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {allSeries.map((s) => (
            <div key={s.id} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-zinc-800">
                <h2 className="text-base font-semibold text-white">{s.name} — {s.year}</h2>
              </div>
              {/* @ts-ignore — joined relation */}
              {(s.points_programs ?? []).map((program) => (
                <div key={program.id}>
                  <div className="px-6 py-3 bg-zinc-800/50 border-b border-zinc-800">
                    {/* @ts-ignore */}
                    <p className="text-sm font-medium text-zinc-300">{program.classes?.name ?? program.name}</p>
                  </div>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-zinc-800">
                        <th className="text-left px-6 py-2 text-xs font-medium text-zinc-400 w-12">Pos</th>
                        <th className="text-left px-6 py-2 text-xs font-medium text-zinc-400">Driver</th>
                        <th className="text-right px-6 py-2 text-xs font-medium text-zinc-400">Pts</th>
                        <th className="text-right px-6 py-2 text-xs font-medium text-zinc-400">Wins</th>
                        <th className="text-right px-6 py-2 text-xs font-medium text-zinc-400">Starts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      {/* @ts-ignore */}
                      {(program.points_standings ?? [])
                        .sort((a: { points: number }, b: { points: number }) => b.points - a.points)
                        .map((standing: { id: string; points: number; wins: number; starts: number; drivers: { first_name: string; last_name: string } }, i: number) => (
                          <tr key={standing.id} className={i === 0 ? 'bg-yellow-950/20' : ''}>
                            <td className="px-6 py-3 text-zinc-400 font-medium">{i + 1}</td>
                            <td className="px-6 py-3 text-white font-medium">
                              {standing.drivers?.first_name} {standing.drivers?.last_name}
                            </td>
                            <td className="px-6 py-3 text-right font-bold text-white">{standing.points}</td>
                            <td className="px-6 py-3 text-right text-zinc-400">{standing.wins}</td>
                            <td className="px-6 py-3 text-right text-zinc-400">{standing.starts}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
