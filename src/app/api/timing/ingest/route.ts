import { createClient } from '@/lib/supabase/server'
import { type NextRequest } from 'next/server'

// Receives lap time data from timing hardware (MyLaps, AMB, etc.)
// POST /api/timing/ingest
// Body: { session_id, transponder_number, lap_time, timestamp }

interface TimingPayload {
  session_id: string
  transponder_number: string
  lap_time: number
  timestamp: string
}

export async function POST(request: NextRequest) {
  const apiKey = request.headers.get('x-timing-api-key')
  if (apiKey !== process.env.TIMING_API_KEY) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let payload: TimingPayload
  try {
    payload = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { session_id, transponder_number, lap_time, timestamp } = payload

  if (!session_id || !transponder_number || !lap_time) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const supabase = await createClient()

  // Look up driver by transponder
  const { data: transponder } = await supabase
    .from('transponders')
    .select('driver_id')
    .eq('transponder_number', transponder_number)
    .eq('is_active', true)
    .single()

  if (!transponder) {
    return Response.json({ error: 'Transponder not found' }, { status: 404 })
  }

  // Look up kart session for this event+driver
  const { data: session } = await supabase
    .from('kart_sessions')
    .select('id, total_laps, best_lap')
    .eq('event_id', session_id)
    .eq('driver_id', transponder.driver_id)
    .single()

  if (!session) {
    // Auto-create session if driver is in this event
    const { error } = await supabase.from('kart_sessions').insert({
      event_id: session_id,
      driver_id: transponder.driver_id,
      total_laps: 1,
      best_lap: lap_time,
      started_at: timestamp,
    })
    if (error) return Response.json({ error: error.message }, { status: 500 })
  } else {
    // Update existing session
    const newBest = session.best_lap == null || lap_time < Number(session.best_lap)
      ? lap_time
      : Number(session.best_lap)

    await supabase
      .from('kart_sessions')
      .update({
        total_laps: session.total_laps + 1,
        best_lap: newBest,
        ended_at: timestamp,
      })
      .eq('id', session.id)
  }

  return Response.json({ ok: true })
}
