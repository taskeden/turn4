import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'

export const metadata = { robots: 'noindex' }

function formatDate(d: string | null): string {
  if (!d) return 'TBD'
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

export default async function ResultsWidget({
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

  const accentColor = (tenant.primary_color as string | null) ?? '#E8651A'

  // Last 5 completed events
  const { data: events } = await supabase
    .from('events')
    .select('id, name, start_date')
    .eq('tenant_id', tenant.id)
    .eq('status', 'completed')
    .order('start_date', { ascending: false })
    .limit(5)

  const eventList = events ?? []

  // For each event, get the feature results
  const eventResults = await Promise.all(
    eventList.map(async (ev) => {
      const { data: races } = await supabase
        .from('races')
        .select('id, race_type, event_classes(classes(name, short_name))')
        .eq('event_id', ev.id)
        .eq('race_type', 'feature')
        .limit(3)

      const raceIds = (races ?? []).map(r => (r as Record<string, unknown>).id as string)

      const { data: results } = raceIds.length > 0
        ? await supabase
            .from('results')
            .select('race_id, finishing_position, driver_id, drivers(first_name, last_name), cars(car_number, color, is_primary)')
            .in('race_id', raceIds)
            .eq('is_official', true)
            .lte('finishing_position', 5)
            .order('finishing_position', { ascending: true })
        : { data: [] }

      return {
        event: ev,
        races: races ?? [],
        results: results ?? [],
      }
    })
  )

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <title>Recent Results — {tenant.name as string}</title>
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: system-ui, -apple-system, sans-serif; background: #111; color: #e4e4e4; font-size: 13px; }
          .header { padding: 10px 14px; border-bottom: 2px solid ${accentColor}; display: flex; align-items: baseline; gap: 8px; }
          .header-track { font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: ${accentColor}; }
          .header-title { font-size: 14px; font-weight: 900; color: #fff; }
          .event { border-bottom: 1px solid #1e1e1e; padding: 10px 14px; }
          .event:last-child { border-bottom: none; }
          .event-name { font-weight: 900; color: #fff; font-size: 13px; }
          .event-date { font-size: 11px; color: #555; margin-top: 1px; margin-bottom: 8px; }
          .race-label { font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${accentColor}; margin-bottom: 4px; margin-top: 8px; }
          .result-row { display: flex; align-items: center; gap: 8px; padding: 3px 0; }
          .pos { font-size: 11px; font-weight: 900; color: #555; width: 18px; flex-shrink: 0; }
          .pos-1 { color: #F5C518; }
          .pos-2 { color: #aaa; }
          .pos-3 { color: #cd7f32; }
          .car { font-size: 13px; font-weight: 900; width: 32px; flex-shrink: 0; }
          .name { font-weight: 600; color: #e4e4e4; }
          .footer { padding: 8px 14px; text-align: center; font-size: 10px; color: #333; border-top: 1px solid #1a1a1a; }
          .footer a { color: #444; text-decoration: none; }
          .empty { padding: 32px; text-align: center; color: #444; font-size: 13px; }
        `}</style>
      </head>
      <body>
        <div className="header">
          <span className="header-track">{tenant.name as string}</span>
          <span className="header-title">Recent Results</span>
        </div>

        {eventResults.length === 0 ? (
          <div className="empty">No results available yet.</div>
        ) : (
          eventResults.map(({ event, races, results }) => {
            if (results.length === 0 && races.length === 0) return null
            return (
              <div key={event.id} className="event">
                <div className="event-name">{event.name}</div>
                <div className="event-date">{formatDate(event.start_date as string | null)}</div>
                {races.map((race) => {
                  const r = race as Record<string, unknown>
                  const raceId = r.id as string
                  const classInfo = (r.event_classes as Record<string, unknown> | null)
                  const classes = classInfo?.classes as Record<string, unknown> | null
                  const className = (classes?.short_name as string | null) ?? (classes?.name as string | null) ?? 'Feature'
                  const raceResults = (results as Record<string, unknown>[]).filter(res => res.race_id === raceId)
                  if (raceResults.length === 0) return null
                  return (
                    <div key={raceId}>
                      <div className="race-label">{className} Feature</div>
                      {raceResults.slice(0, 5).map((res) => {
                        const driver = res.drivers as Record<string, unknown> | null
                        const carsArr = Array.isArray(res.cars) ? res.cars : res.cars ? [res.cars] : []
                        const primaryCar = (carsArr as Record<string, unknown>[]).find(c => c.is_primary) ?? carsArr[0]
                        const carNumber = (primaryCar?.car_number as string) ?? '?'
                        const carColor = (primaryCar?.color as string) ?? accentColor
                        const pos = res.finishing_position as number
                        const posClass = pos === 1 ? 'pos pos-1' : pos === 2 ? 'pos pos-2' : pos === 3 ? 'pos pos-3' : 'pos'
                        return (
                          <div key={`${raceId}-${res.driver_id}`} className="result-row">
                            <span className={posClass}>{pos}</span>
                            <span className="car" style={{ color: carColor }}>#{carNumber}</span>
                            <span className="name">
                              {driver ? `${driver.first_name} ${driver.last_name}` : 'Unknown'}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            )
          })
        )}

        <div className="footer">
          <a href={`https://www.turn4.live/${trackSlug}/results`} target="_blank" rel="noopener">
            Full results at turn4.live
          </a>
        </div>
      </body>
    </html>
  )
}
