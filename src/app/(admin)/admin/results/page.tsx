import { createAdminClient } from '@/lib/supabase/server'
import { ResultsTable } from './results-table'

// ─── Types ────────────────────────────────────────────────────────────────────

export type ResultRow = {
  id: string
  finishing_position: number | null
  laps_completed: number | null
  payout_amount: number | null
  points_earned: number | null
  is_official: boolean | null
  created_at: string
  races: { race_type: string } | null
  drivers: { first_name: string; last_name: string } | null
  events: {
    id: string
    name: string
    event_date: string | null
    tenant_id: string
    tenants: { name: string; slug: string; primary_color: string | null } | null
  } | null
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminResultsPage() {
  const admin = createAdminClient()

  const [
    { data: rawResults },
    { count: totalResults },
    { count: officialResults },
  ] = await Promise.all([
    admin
      .from('results')
      .select(`
        id, finishing_position, laps_completed:laps_complete, payout_amount, points_earned, is_official, created_at,
        races(race_type),
        drivers(first_name, last_name),
        events(id, name, event_date, tenant_id, tenants(name, slug, primary_color))
      `)
      .eq('is_official', true)
      .order('created_at', { ascending: false })
      .limit(200),
    admin.from('results').select('*', { count: 'exact', head: true }),
    admin.from('results').select('*', { count: 'exact', head: true }).eq('is_official', true),
  ])

  const results = (rawResults ?? []) as unknown as ResultRow[]

  return (
    <div className="p-8">
      <ResultsTable
        results={results}
        totalResults={totalResults ?? 0}
        officialResults={officialResults ?? 0}
      />
    </div>
  )
}
