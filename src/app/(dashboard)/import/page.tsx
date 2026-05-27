import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { ImportClient } from './import-client'

export default async function ImportPage() {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()
  const year = new Date().getFullYear()

  // Fetch active points programs for this tenant so standings import can pick one
  const { data: seriesRows } = await supabase
    .from('series')
    .select('id, name, year, points_programs(id, name, classes(name))')
    .eq('tenant_id', tenantId)
    .eq('is_active', true)
    .order('year', { ascending: false })
    .limit(3)

  const programs: { id: string; label: string }[] = []
  for (const s of seriesRows ?? []) {
    const progs = (s.points_programs as unknown[]) ?? []
    for (const p of progs) {
      const prog = p as Record<string, unknown>
      const cls = prog.classes as Record<string, unknown> | null
      programs.push({
        id: prog.id as string,
        label: `${s.year} — ${s.name}${cls?.name ? ` (${cls.name})` : ''}`,
      })
    }
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-black text-white">Import</h1>
        <p className="text-zinc-500 text-sm mt-1">Bulk import drivers or standings from a CSV file.</p>
      </div>
      <ImportClient programs={programs} />
    </div>
  )
}
