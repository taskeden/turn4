import { NextResponse, type NextRequest } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ trackSlug: string }> },
) {
  const { trackSlug } = await params
  const supabase = createServiceClient()

  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name, slug')
    .eq('slug', trackSlug)
    .eq('is_active', true)
    .single()

  if (!tenant) {
    return NextResponse.json({ error: 'Track not found' }, { status: 404 })
  }

  const season = req.nextUrl.searchParams.get('season')
    ? Number(req.nextUrl.searchParams.get('season'))
    : new Date().getFullYear()

  const startDate = `${season}-01-01`
  const endDate = `${season}-12-31`

  const { data: events } = await supabase
    .from('events')
    .select('id, name, description, event_type, status, event_date, doors_open, race_start, is_public, notes')
    .eq('tenant_id', tenant.id)
    .eq('is_public', true)
    .gte('event_date', startDate)
    .lte('event_date', endDate)
    .order('event_date', { ascending: true })

  const formatted = (events ?? []).map((ev) => ({
    id: ev.id,
    name: ev.name,
    description: ev.description,
    type: ev.event_type,
    date: ev.event_date,
    doors_open: ev.doors_open,
    race_start: ev.race_start,
    status: ev.status,
    notes: ev.notes,
  }))

  return NextResponse.json(
    {
      track: tenant.name,
      slug: tenant.slug,
      season,
      events: formatted,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
        'Access-Control-Allow-Origin': '*',
      },
    },
  )
}
