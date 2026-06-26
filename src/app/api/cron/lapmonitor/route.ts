import { createAdminClient } from '@/lib/supabase/server'
import { type NextRequest } from 'next/server'

// Polls lapmonitor.live for active session data and stores lap times.
// Called by Vercel Cron (every 30s during race nights) or triggered manually.
// The Handle track ID: 199025113

interface LapMonitorEntry {
  transponder: string
  position: number
  laps: number
  bestLap: number | null   // milliseconds
  lastLap: number | null
  driverName?: string
}

interface LapMonitorSession {
  sessionId: string
  sessionName: string
  status: 'active' | 'stopped' | 'idle'
  currentLap: number
  totalLaps: number
  entries: LapMonitorEntry[]
}

async function fetchLapMonitorSession(trackId: string): Promise<LapMonitorSession | null> {
  const url = `https://lapmonitor.live/api/scoring/${trackId}`
  try {
    const res = await fetch(url, {
      headers: { 'Accept': 'application/json' },
      next: { revalidate: 0 },
    })
    if (!res.ok) return null
    const raw = await res.json()

    // LapMonitor returns a flat scoring payload — map to our schema
    if (!raw || typeof raw !== 'object') return null

    const entries: LapMonitorEntry[] = (raw.competitors ?? raw.entries ?? []).map((c: Record<string, unknown>) => ({
      transponder: String(c.transponder ?? c.transponder_id ?? c.id ?? ''),
      position: Number(c.position ?? c.pos ?? 0),
      laps: Number(c.laps ?? c.lap_count ?? 0),
      bestLap: c.best_lap != null ? Number(c.best_lap) : null,
      lastLap: c.last_lap != null ? Number(c.last_lap) : null,
      driverName: String(c.driver_name ?? c.name ?? ''),
    })).filter((e: LapMonitorEntry) => e.transponder)

    return {
      sessionId: String(raw.session_id ?? raw.id ?? trackId),
      sessionName: String(raw.session_name ?? raw.name ?? 'Active Session'),
      status: (raw.status === 'active' || raw.running === true) ? 'active' : 'stopped',
      currentLap: Number(raw.current_lap ?? raw.lap ?? 0),
      totalLaps: Number(raw.total_laps ?? raw.laps ?? 0),
      entries,
    }
  } catch {
    return null
  }
}

export async function GET(request: NextRequest) {
  const cronSecret = request.headers.get('x-cron-secret')
  if (process.env.CRON_SECRET && cronSecret !== process.env.CRON_SECRET) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()

  // Find tenants with a LapMonitor track ID configured
  const { data: tenants } = await supabase
    .from('tenants')
    .select('id, name, settings')
    .eq('is_active', true)

  const withLapMonitor = (tenants ?? []).filter(t => {
    const s = t.settings as Record<string, unknown> | null
    return s?.lapmonitor_track_id
  })

  if (withLapMonitor.length === 0) {
    return Response.json({ ok: true, message: 'No tenants with LapMonitor configured' })
  }

  const results: Record<string, string> = {}

  for (const tenant of withLapMonitor) {
    const settings = tenant.settings as Record<string, unknown>
    const trackId = String(settings.lapmonitor_track_id)

    const session = await fetchLapMonitorSession(trackId)
    if (!session || session.status !== 'active' || session.entries.length === 0) {
      results[tenant.name as string] = 'no active session'
      continue
    }

    // Find in-progress race for this tenant
    const { data: race } = await supabase
      .from('races')
      .select('id, event_id, laps_completed:laps_complete')
      .eq('tenant_id', tenant.id)
      .eq('status', 'in_progress')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (!race) {
      results[tenant.name as string] = 'no in-progress race'
      continue
    }

    // Update race lap count
    if (session.currentLap > 0 && session.currentLap !== race.laps_completed) {
      await supabase
        .from('races')
        .update({ laps_complete: session.currentLap } as object)
        .eq('id', race.id)
    }

    // Match transponders to drivers and update kart_sessions
    const transponderIds = session.entries.map(e => e.transponder).filter(Boolean)
    if (transponderIds.length === 0) {
      results[tenant.name as string] = 'no transponders'
      continue
    }

    const { data: transponders } = await supabase
      .from('transponders')
      .select('transponder_number, driver_id')
      .in('transponder_number', transponderIds)
      .eq('is_active', true)

    const transponderMap: Record<string, string> = {}
    for (const t of transponders ?? []) {
      transponderMap[t.transponder_number as string] = t.driver_id as string
    }

    let updated = 0
    for (const entry of session.entries) {
      const driverId = transponderMap[entry.transponder]
      if (!driverId) continue

      const bestLapMs = entry.bestLap
      const bestLapSec = bestLapMs != null ? bestLapMs / 1000 : null

      // Upsert kart_session for this driver+event
      await supabase
        .from('kart_sessions')
        .upsert({
          event_id: race.event_id,
          driver_id: driverId,
          total_laps: entry.laps,
          best_lap: bestLapSec,
          ended_at: new Date().toISOString(),
        } as object, { onConflict: 'event_id,driver_id' })

      updated++
    }

    results[tenant.name as string] = `${updated} drivers updated`
  }

  return Response.json({ ok: true, results })
}
