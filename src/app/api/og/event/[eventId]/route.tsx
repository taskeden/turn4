import { ImageResponse } from 'next/og'
import { createAdminClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params
  const admin = createAdminClient()

  const [eventRes, racesRes] = await Promise.all([
    admin
      .from('events')
      .select('name, event_date, tenant_id, tenants(name, primary_color)')
      .eq('id', eventId)
      .single(),
    admin
      .from('races')
      .select('id, race_type, race_status:status, event_classes(classes(name))')
      .eq('event_id', eventId)
      .eq('race_type', 'feature')
      .eq('status', 'complete'),
  ])

  const event = eventRes.data as {
    name: string
    event_date: string | null
    tenant_id: string
    tenants: { name: string; primary_color: string | null } | null
  } | null

  const trackName = (event?.tenants?.name as string | null) ?? 'Turn4'
  const eventName = (event?.name as string) ?? 'Race Night'
  const color = (event?.tenants?.primary_color as string | null) ?? '#ff5a1f'
  const dateStr = event?.event_date
    ? new Date(`${event.event_date}T12:00:00`).toLocaleDateString('en-US', {
        weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
      })
    : ''

  // Get feature winners — Supabase returns nested joins as arrays, cast via unknown
  type RaceRow = { id: string; race_type: string; race_status: string; event_classes: { classes: { name: string }[] | { name: string } | null } | null }
  const featureRaceIds = ((racesRes.data ?? []) as unknown as RaceRow[])
    .map(r => {
      const ec = r.event_classes
      const clsRaw = ec?.classes
      const clsArr = Array.isArray(clsRaw) ? clsRaw : clsRaw ? [clsRaw] : []
      return { id: r.id, className: (clsArr[0] ?? null)?.name ?? null }
    })

  const winners: { name: string; carNumber: string; carColor: string; className: string | null }[] = []
  if (featureRaceIds.length > 0) {
    const { data: winnerResults } = await admin
      .from('results')
      .select('race_id, driver_id, drivers(first_name, last_name), cars(car_number, color, is_primary)')
      .in('race_id', featureRaceIds.map(r => r.id))
      .eq('finishing_position', 1)

    for (const w of winnerResults ?? []) {
      const driverRaw = w.drivers as unknown
      const dArr = Array.isArray(driverRaw) ? driverRaw : driverRaw ? [driverRaw] : []
      const d = (dArr[0] ?? null) as { first_name: string; last_name: string } | null
      const carsRaw = w.cars as unknown
      const cArr = Array.isArray(carsRaw) ? carsRaw : carsRaw ? [carsRaw] : []
      const primaryCar = cArr.find((c: { is_primary: boolean }) => c.is_primary) ?? cArr[0] ?? null
      const car = primaryCar as { car_number: string; color: string | null } | null
      const className = featureRaceIds.find(r => r.id === (w.race_id as string))?.className ?? null
      if (d) {
        winners.push({
          name: `${d.first_name} ${d.last_name}`,
          carNumber: car?.car_number ?? '?',
          carColor: car?.color ?? color,
          className,
        })
      }
    }
  }

  const hasWinners = winners.length > 0

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          background: '#111111',
          display: 'flex',
          fontFamily: 'system-ui, sans-serif',
          overflow: 'hidden',
        }}
      >
        {/* Color accent bar */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '6px', background: color }} />

        {/* Left content */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, padding: '56px 64px 56px 64px' }}>
          {/* Track brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '40px', height: '40px', borderRadius: '10px',
              background: '#ff5a1f', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '14px', fontWeight: '900', color: '#000',
            }}>T4</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ color: '#a1a1aa', fontSize: '13px', fontWeight: '700', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                {trackName}
              </span>
            </div>
          </div>

          {/* Event name */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ fontSize: '52px', fontWeight: '900', color: '#fff', lineHeight: 1.1, letterSpacing: '-1px' }}>
              {eventName}
            </div>
            {dateStr && (
              <div style={{ fontSize: '22px', color: '#71717a', fontWeight: '500' }}>
                {dateStr}
              </div>
            )}
          </div>

          {/* Winners */}
          {hasWinners && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {winners.slice(0, 3).map((w, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{
                    width: '44px', height: '44px', borderRadius: '10px',
                    background: `${w.carColor}18`,
                    border: `2px solid ${w.carColor}50`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '16px', fontWeight: '900', color: w.carColor,
                  }}>{w.carNumber}</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontSize: '20px', fontWeight: '800', color: '#fff' }}>{w.name}</span>
                    {w.className && (
                      <span style={{ fontSize: '13px', color: '#71717a' }}>{w.className} Feature Winner</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {!hasWinners && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '18px', color: '#71717a' }}>Race Results · Turn4</span>
            </div>
          )}
        </div>

        {/* Right: checkered accent */}
        <div style={{
          width: '340px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          position: 'relative',
        }}>
          <div style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(135deg, ${color}18 0%, ${color}08 50%, transparent 100%)`,
          }} />
          {hasWinners && winners[0] && (
            <div style={{
              width: '200px', height: '200px',
              borderRadius: '28px',
              background: `${winners[0].carColor}14`,
              border: `3px solid ${winners[0].carColor}40`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1,
            }}>
              <span style={{ fontSize: '110px', fontWeight: '900', color: winners[0].carColor, lineHeight: 1 }}>
                {winners[0].carNumber}
              </span>
            </div>
          )}
          {!hasWinners && (
            <div style={{
              width: '200px', height: '200px',
              borderRadius: '28px',
              background: `${color}14`,
              border: `3px solid ${color}40`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1,
            }}>
              <span style={{ fontSize: '64px', fontWeight: '900', color, lineHeight: 1 }}>T4</span>
            </div>
          )}
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
