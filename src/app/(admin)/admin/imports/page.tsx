import { createAdminClient } from '@/lib/supabase/server'
import { ImportsClient } from './imports-client'

export type ImportJobRow = {
  id: string
  kind: string
  filename: string | null
  status: string
  summary: Record<string, unknown> | null
  created_at: string
  trackName: string | null
}

export default async function AdminImportsPage() {
  const admin = createAdminClient()

  const { data: rawJobs } = await admin
    .from('import_jobs')
    .select('id, tenant_id, kind, filename, status, summary, created_at')
    .order('created_at', { ascending: false })
    .limit(200)

  if (!rawJobs?.length) {
    return (
      <div className="p-8 max-w-5xl">
        <div className="mb-6">
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
          <h1 className="text-3xl font-black text-white tracking-tight">Import Jobs</h1>
          <p className="text-zinc-500 text-sm mt-1">CSV imports of drivers, results, and schedules</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-12 text-center">
          <p className="text-zinc-500 text-sm font-medium">No import jobs yet</p>
          <p className="text-zinc-600 text-xs mt-1">Import jobs will appear here when tracks upload CSV files</p>
        </div>
      </div>
    )
  }

  const tenantIds = [...new Set(rawJobs.map(j => j.tenant_id as string).filter(Boolean))]
  let tenantMap: Map<string, string> = new Map()

  if (tenantIds.length > 0) {
    const { data: tenants } = await admin.from('tenants').select('id, name').in('id', tenantIds)
    tenantMap = new Map((tenants ?? []).map(t => [t.id as string, t.name as string]))
  }

  const jobs: ImportJobRow[] = rawJobs.map(j => ({
    id: j.id as string,
    kind: j.kind as string,
    filename: j.filename as string | null,
    status: j.status as string,
    summary: j.summary as Record<string, unknown> | null,
    created_at: j.created_at as string,
    trackName: tenantMap.get(j.tenant_id as string) ?? null,
  }))

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-6">
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
        <h1 className="text-3xl font-black text-white tracking-tight">Import Jobs</h1>
        <p className="text-zinc-500 text-sm mt-1">{jobs.length} jobs · {jobs.filter(j => j.status === 'failed').length} failed</p>
      </div>
      <ImportsClient jobs={jobs} />
    </div>
  )
}
