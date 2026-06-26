import { createAdminClient, createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createAdminClient()
  const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const [
    tenants,
    drivers,
    events,
    races,
    results,
    classes,
    pointsStandings,
    profiles,
  ] = await Promise.all([
    admin.from('tenants').select('id, name, slug, city, state, plan, is_active, created_at'),
    admin.from('drivers').select('id, first_name, last_name, city, state, is_active, created_at'),
    admin.from('events').select('id, tenant_id, name, event_date, status, created_at'),
    admin.from('races').select('id, event_id, race_type, race_status:status, laps_completed:laps_complete, created_at'),
    admin.from('results').select('id, race_id, driver_id, tenant_id, finishing_position, points_earned, is_official'),
    admin.from('classes').select('id, tenant_id, name, short_name, is_active'),
    admin.from('points_standings').select('id, driver_id, tenant_id, position, points_total, wins'),
    admin.from('profiles').select('id, email, first_name, last_name, role, created_at'),
  ])

  const dump = {
    exported_at: new Date().toISOString(),
    counts: {
      tenants: tenants.data?.length ?? 0,
      drivers: drivers.data?.length ?? 0,
      events: events.data?.length ?? 0,
      races: races.data?.length ?? 0,
      results: results.data?.length ?? 0,
    },
    tenants: tenants.data ?? [],
    drivers: drivers.data ?? [],
    events: events.data ?? [],
    races: races.data ?? [],
    results: results.data ?? [],
    classes: classes.data ?? [],
    points_standings: pointsStandings.data ?? [],
    profiles: profiles.data ?? [],
  }

  return new NextResponse(JSON.stringify(dump, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="turn4-export-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  })
}
