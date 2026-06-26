'use client'

interface StandingRow {
  position: number
  position_change: number
  points_total: number
  points_behind_leader: number
  events_started: number
  wins: number
  top5s: number
  top10s: number
  driver_name: string
  avatar_url: string | null
  number_graphic_url?: string | null
  car_number: string
  car_color: string
}

interface Props {
  standings: StandingRow[]
  className: string
  completedRounds: number
  totalRounds: number
  tenantName: string
  year: number
}

function PositionBadge({ pos }: { pos: number }) {
  const style =
    pos === 1 ? 'text-yellow-400' :
    pos === 2 ? 'text-zinc-300' :
    pos === 3 ? 'text-amber-600' :
    'text-zinc-500'
  return <span className={`text-lg font-black tabular-nums ${style}`}>{pos}</span>
}

function PositionChange({ delta }: { delta: number }) {
  if (delta > 0) {
    return (
      <span className="flex items-center gap-0.5 text-green-400 text-xs font-bold">
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
        </svg>
        {delta}
      </span>
    )
  }
  if (delta < 0) {
    return (
      <span className="flex items-center gap-0.5 text-red-400 text-xs font-bold">
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
        {Math.abs(delta)}
      </span>
    )
  }
  return <span className="text-zinc-700 text-sm">—</span>
}

export function PointsTable({ standings, className, completedRounds, totalRounds, tenantName, year }: Props) {
  const title = `${className} Championship`

  if (standings.length === 0) {
    return (
      <div>
        <div className="mb-8">
          <h1 className="text-2xl font-black text-white">{title}</h1>
          <p className="text-zinc-500 mt-1 text-sm">{year} Season</p>
        </div>
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl px-6 py-20 text-center">
          <p className="text-zinc-500 text-sm">
            No standings yet. Points will appear after the first official race night.
          </p>
        </div>
      </div>
    )
  }

  const totalDrivers = standings.length

  return (
    <div>
      {/* Header */}
      <div className="flex items-end justify-between mb-6 gap-4 flex-wrap">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#ff5a1f] mb-1">
            {year} Season
          </p>
          <h1 className="text-2xl font-black text-white">{title}</h1>
          <p className="text-zinc-500 text-sm mt-1">
            {completedRounds > 0
              ? `After Round ${completedRounds} of ${totalRounds}`
              : `${totalRounds} rounds scheduled`}
            <span className="mx-2 text-zinc-700">·</span>
            {totalDrivers} drivers
          </p>
        </div>
        <div className="text-right flex-shrink-0">
          <div className="text-xs text-zinc-600 uppercase tracking-wider mb-1">Points leader</div>
          <div className="text-white font-black text-lg">{standings[0].driver_name}</div>
          <div className="text-yellow-400 font-bold text-sm">{standings[0].points_total} pts</div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/[0.06]">
              <th className="text-left px-5 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider w-12">Pos</th>
              <th className="px-2 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider w-8">△</th>
              <th className="text-left px-3 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider w-16">No.</th>
              <th className="text-left px-3 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider">Driver</th>
              <th className="text-right px-4 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider hidden sm:table-cell">Starts</th>
              <th className="text-right px-4 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider hidden md:table-cell">Wins</th>
              <th className="text-right px-4 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider hidden lg:table-cell">Top 5s</th>
              <th className="text-right px-4 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider hidden lg:table-cell">Top 10s</th>
              <th className="text-right px-5 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider">Points</th>
              <th className="text-right px-5 py-3 text-xs font-bold text-zinc-600 uppercase tracking-wider hidden sm:table-cell">Behind</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((row, i) => {
              const isLeader = row.position === 1
              const isTop3 = row.position <= 3

              return (
                <tr
                  key={row.position}
                  className={`border-b border-white/[0.03] transition-colors ${
                    isLeader
                      ? 'bg-yellow-950/20'
                      : i % 2 === 0
                        ? 'bg-transparent'
                        : 'bg-white/[0.015]'
                  } hover:bg-white/[0.04]`}
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      {isLeader && (
                        <svg className="w-3.5 h-3.5 text-yellow-500 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                        </svg>
                      )}
                      <PositionBadge pos={row.position} />
                    </div>
                  </td>
                  <td className="px-2 py-3.5 text-center">
                    <PositionChange delta={row.position_change} />
                  </td>
                  <td className="px-3 py-3.5">
                    {row.number_graphic_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={row.number_graphic_url}
                        alt={`#${row.car_number}`}
                        className="h-7 w-auto"
                      />
                    ) : (
                      <span
                        className="inline-flex items-center justify-center min-w-[2rem] px-1.5 py-0.5 rounded text-xs font-black border"
                        style={{
                          color: row.car_color,
                          borderColor: `${row.car_color}40`,
                          backgroundColor: `${row.car_color}12`,
                        }}
                      >
                        {row.car_number}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3.5">
                    <span className={`font-semibold ${isTop3 ? 'text-white' : 'text-zinc-200'}`}>
                      {row.driver_name}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right text-zinc-400 tabular-nums hidden sm:table-cell">
                    {row.events_started}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums hidden md:table-cell">
                    <span className={row.wins > 0 ? 'text-yellow-400 font-bold' : 'text-zinc-600'}>
                      {row.wins}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right text-zinc-400 tabular-nums hidden lg:table-cell">
                    {row.top5s}
                  </td>
                  <td className="px-4 py-3.5 text-right text-zinc-400 tabular-nums hidden lg:table-cell">
                    {row.top10s}
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums">
                    <span className={`font-black text-base ${isLeader ? 'text-yellow-300' : 'text-white'}`}>
                      {row.points_total.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums hidden sm:table-cell">
                    {isLeader ? (
                      <span className="text-zinc-700 text-xs">—</span>
                    ) : (
                      <span className="text-red-400 text-sm font-medium">
                        -{row.points_behind_leader}
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {tenantName && (
        <p className="text-xs text-zinc-700 mt-4 text-center">
          {tenantName} · {year} {title}
        </p>
      )}
    </div>
  )
}
