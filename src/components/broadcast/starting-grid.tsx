/**
 * Starting grid — the staggered inside/outside lineup board fans/racers read to find
 * exactly where they start. Odd positions = INSIDE (pole line), even = OUTSIDE, in rows
 * of two with the outside column staggered back, like cars rolling to the start/finish.
 * Pure presentational (server-renderable); data comes from the `lineups` table.
 */
export type GridCar = {
  startPos: number
  carNumber: string | null
  driverName: string
  accent?: string | null
}

function Slot({ car, cellVh }: { car: GridCar; cellVh: number }) {
  const pole = car.startPos === 1
  // open-bottom "bracket" (⊓) drawn in the driver's car colour
  const stroke = pole ? '#FFC21A' : car.accent || '#E11D2A'
  return (
    <div className="flex items-end" style={{ height: `${cellVh}vh` }}>
      <div
        className="relative w-full flex items-center gap-[1.1vw] px-[1.4vw]"
        style={{
          height: `${cellVh * 0.86}vh`,
          borderStyle: 'solid',
          borderColor: stroke,
          borderWidth: '0.5vh 0.5vh 0 0.5vh',
          borderTopLeftRadius: '1.8vh',
          borderTopRightRadius: '1.8vh',
          background: pole
            ? 'linear-gradient(180deg, rgba(255,194,26,0.16), transparent 85%)'
            : 'linear-gradient(180deg, rgba(255,255,255,0.05), transparent 85%)',
          boxShadow: pole ? '0 0 26px -6px rgba(255,194,26,0.55)' : undefined,
        }}
      >
        <div className="flex flex-col items-center justify-center shrink-0" style={{ minWidth: '2.6ch' }}>
          <span className="font-display leading-none" style={{ fontSize: `${cellVh * 0.46}vh`, color: pole ? '#FFC21A' : '#fff' }}>
            {car.startPos}
          </span>
          <span className="uppercase tracking-[0.2em] leading-none" style={{ fontSize: `${cellVh * 0.12}vh`, color: 'rgba(232,224,208,0.45)' }}>
            {pole ? 'Pole' : 'Pos'}
          </span>
        </div>
        <span className="font-display leading-none shrink-0" style={{ fontSize: `${cellVh * 0.4}vh`, color: stroke }}>
          #{car.carNumber ?? '—'}
        </span>
        <span
          className="font-display uppercase truncate flex-1 min-w-0 leading-[1.25] pb-[0.1em]"
          style={{ fontSize: `${cellVh * 0.36}vh`, color: '#F5F0E8' }}
        >
          {car.driverName}
        </span>
      </div>
    </div>
  )
}

export function StartingGrid({ rows }: { rows: GridCar[] }) {
  const sorted = rows.slice().sort((a, b) => a.startPos - b.startPos)
  const inside = sorted.filter((r) => r.startPos % 2 === 1) // pole line
  const outside = sorted.filter((r) => r.startPos % 2 === 0)
  const numRows = Math.max(inside.length, outside.length, 1)
  const cellVh = Math.max(6.5, Math.min(13, 64 / numRows))

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* start / finish line (inline checker so it never depends on a global CSS class) */}
      <div
        className="rounded-md mb-[1.4vh] flex items-center justify-center shrink-0"
        style={{
          height: '2.6vh',
          backgroundColor: 'rgba(255,255,255,0.06)',
          backgroundImage:
            'linear-gradient(45deg, rgba(255,255,255,0.18) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.18) 75%), linear-gradient(45deg, rgba(255,255,255,0.18) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.18) 75%)',
          backgroundSize: '16px 16px',
          backgroundPosition: '0 0, 8px 8px',
        }}
      >
        <span className="font-display uppercase tracking-[0.35em] px-4" style={{ background: '#1A1A1A', color: 'rgba(245,240,232,0.9)', fontSize: 'clamp(0.6rem,1.2vw,1.1rem)' }}>
          Start / Finish
        </span>
      </div>

      {/* column headers */}
      <div className="grid grid-cols-2 gap-[3vw] mb-[1.2vh] text-center shrink-0">
        <span className="font-display uppercase tracking-[0.25em]" style={{ color: '#FFC21A', fontSize: 'clamp(0.7rem,1.5vw,1.4rem)' }}>Inside · Pole</span>
        <span className="font-display uppercase tracking-[0.25em]" style={{ color: 'rgba(232,224,208,0.5)', fontSize: 'clamp(0.7rem,1.5vw,1.4rem)' }}>Outside</span>
      </div>

      {/* staggered grid */}
      <div className="relative grid grid-cols-2 gap-[3vw] flex-1 min-h-0">
        <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 border-l-2 border-dashed border-white/10" />
        <div className="flex flex-col gap-[1.3vh]">
          {inside.map((c) => (
            <Slot key={c.startPos} car={c} cellVh={cellVh} />
          ))}
        </div>
        <div className="flex flex-col gap-[1.3vh]" style={{ marginTop: `${cellVh / 2}vh` }}>
          {outside.map((c) => (
            <Slot key={c.startPos} car={c} cellVh={cellVh} />
          ))}
        </div>
      </div>
    </div>
  )
}
