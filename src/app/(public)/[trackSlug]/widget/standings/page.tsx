import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'

export const metadata = { robots: 'noindex' }

export default async function StandingsWidget({
  params,
}: {
  params: Promise<{ trackSlug: string }>
}) {
  const { trackSlug } = await params
  const supabase = createAdminClient()

  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name, primary_color')
    .eq('slug', trackSlug)
    .single()

  if (!tenant) notFound()

  const year = new Date().getFullYear()

  const { data: series } = await supabase
    .from('series')
    .select('id, name, points_programs(id, class_id, classes(name, short_name))')
    .eq('tenant_id', tenant.id)
    .eq('year', year)
    .eq('is_active', true)
    .limit(1)
    .maybeSingle()

  const accentColor = (tenant.primary_color as string | null) ?? '#E8651A'
  const programs = (series?.points_programs as unknown[]) ?? []
  const firstProgram = programs[0] as Record<string, unknown> | undefined
  const programId = firstProgram?.id as string | undefined
  const className = (firstProgram?.classes as Record<string, unknown> | null)?.name as string ?? 'Championship'

  const standings = programId
    ? await supabase
        .from('points_standings')
        .select('position, points_total, wins, top5s, events_started, driver_id, drivers(first_name, last_name), cars(car_number, color, is_primary)')
        .eq('points_program_id', programId)
        .order('position', { ascending: true })
        .limit(25)
    : { data: [] }

  const rows = standings.data ?? []

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <title>{className} Standings — {tenant.name as string}</title>
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: system-ui, -apple-system, sans-serif; background: #111; color: #e4e4e4; font-size: 13px; }
          .header { padding: 10px 14px; border-bottom: 2px solid ${accentColor}; display: flex; align-items: baseline; gap: 8px; }
          .header-track { font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: ${accentColor}; }
          .header-title { font-size: 14px; font-weight: 900; color: #fff; }
          table { width: 100%; border-collapse: collapse; }
          th { text-align: left; padding: 6px 10px; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #555; border-bottom: 1px solid #222; }
          td { padding: 7px 10px; border-bottom: 1px solid #1a1a1a; vertical-align: middle; }
          tr:last-child td { border-bottom: none; }
          tr:hover td { background: #161616; }
          .pos { font-weight: 900; color: #888; font-size: 11px; width: 28px; }
          .pos-top { color: ${accentColor}; }
          .car { font-weight: 900; font-size: 15px; width: 36px; }
          .name { font-weight: 600; color: #fff; }
          .pts { font-weight: 900; color: ${accentColor}; text-align: right; }
          .stat { color: #555; text-align: right; font-size: 11px; }
          .footer { padding: 8px 14px; text-align: center; font-size: 10px; color: #333; border-top: 1px solid #1a1a1a; }
          .footer a { color: #444; text-decoration: none; }
          .empty { padding: 32px; text-align: center; color: #444; font-size: 13px; }
        `}</style>
      </head>
      <body>
        <div className="header">
          <span className="header-track">{tenant.name as string}</span>
          <span className="header-title">{year} {className}</span>
        </div>

        {rows.length === 0 ? (
          <div className="empty">No standings available yet.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Pos</th>
                <th>Car</th>
                <th>Driver</th>
                <th style={{ textAlign: 'right' }}>Pts</th>
                <th style={{ textAlign: 'right' }}>W</th>
                <th style={{ textAlign: 'right' }}>St</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const r = row as Record<string, unknown>
                const driver = r.drivers as Record<string, unknown> | null
                const carsArr = Array.isArray(r.cars) ? r.cars : r.cars ? [r.cars] : []
                const primaryCar = (carsArr as Record<string, unknown>[]).find(c => c.is_primary) ?? carsArr[0]
                const carNumber = (primaryCar?.car_number as string) ?? '?'
                const carColor = (primaryCar?.color as string) ?? accentColor
                const pos = r.position as number
                return (
                  <tr key={r.driver_id as string}>
                    <td className={`pos ${pos <= 3 ? 'pos-top' : ''}`}>{pos}</td>
                    <td className="car" style={{ color: carColor }}>#{carNumber}</td>
                    <td className="name">
                      {driver ? `${driver.first_name} ${driver.last_name}` : 'Unknown'}
                    </td>
                    <td className="pts">{r.points_total as number}</td>
                    <td className="stat">{(r.wins as number) ?? 0}</td>
                    <td className="stat">{(r.events_started as number) ?? 0}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        <div className="footer">
          <a href={`https://www.turn4.live/${trackSlug}/standings`} target="_blank" rel="noopener">
            Full standings at turn4.live
          </a>
        </div>
      </body>
    </html>
  )
}
