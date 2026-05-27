import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { getPositionSuffix } from '@/lib/utils'

export default async function PublicStandingsPage({
  params,
}: {
  params: Promise<{ trackSlug: string }>
}) {
  const { trackSlug } = await params
  const supabase = createAdminClient()

  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name')
    .eq('slug', trackSlug)
    .single()

  if (!tenant) notFound()

  const { data: series } = await supabase
    .from('series')
    .select('*, points_programs(*, classes(name), points_standings(*, drivers(first_name, last_name)))')
    .eq('tenant_id', tenant.id)
    .eq('is_active', true)
    .order('year', { ascending: false })

  const allSeries = series ?? []

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <header className="border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <a href={`/${trackSlug}`} className="text-sm text-zinc-500 hover:text-zinc-300">
            &larr; {tenant.name}
          </a>
          <h1 className="text-xl font-bold mt-1">Points Standings</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {allSeries.length === 0 ? (
          <p className="text-zinc-500 text-sm text-center py-12">No active points series.</p>
        ) : (
          allSeries.map((s) => (
            <div key={s.id} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-zinc-800">
                <h2 className="text-base font-semibold">{s.name} — {s.year}</h2>
              </div>
              {/* @ts-ignore */}
              {(s.points_programs ?? []).map((program) => (
                <div key={program.id}>
                  <div className="px-6 py-3 bg-zinc-800/50 border-b border-zinc-800">
                    {/* @ts-ignore */}
                    <p className="text-sm font-medium text-zinc-300">{program.classes?.name}</p>
                  </div>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-zinc-800">
                        <th className="text-left px-6 py-2 text-xs font-medium text-zinc-400 w-12">Pos</th>
                        <th className="text-left px-6 py-2 text-xs font-medium text-zinc-400">Driver</th>
                        <th className="text-right px-6 py-2 text-xs font-medium text-zinc-400">Points</th>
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
                            <td className="px-6 py-3 text-zinc-400 font-medium">{getPositionSuffix(i + 1)}</td>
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
          ))
        )}
      </main>
    </div>
  )
}
