import { createAdminClient } from '@/lib/supabase/server'
import { AuditClient } from './audit-client'

export type AuditRow = {
  id: string
  actor_user_id: string
  action: string
  target_type: string | null
  target_id: string | null
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  note: string | null
  created_at: string
  actorEmail: string | null
}

export default async function AdminAuditPage() {
  const admin = createAdminClient()

  const { data: rawLogs } = await admin
    .from('admin_audit_log')
    .select('id, actor_user_id, action, target_type, target_id, before, after, note, created_at')
    .order('created_at', { ascending: false })
    .limit(200)

  if (!rawLogs?.length) {
    return (
      <div className="p-8 max-w-6xl">
        <div className="mb-6">
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
          <h1 className="text-3xl font-black text-white tracking-tight">Audit Log</h1>
          <p className="text-zinc-500 text-sm mt-1">All privileged admin actions are recorded here</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-12 text-center">
          <p className="text-zinc-500 text-sm font-medium">No audit entries yet</p>
          <p className="text-zinc-600 text-xs mt-1">Admin actions will be logged here automatically</p>
        </div>
      </div>
    )
  }

  const actorIds = [...new Set(rawLogs.map(l => l.actor_user_id as string).filter(Boolean))]
  let emailMap: Map<string, string> = new Map()

  if (actorIds.length > 0) {
    const { data: profiles } = await admin
      .from('profiles')
      .select('id, email')
      .in('id', actorIds)
    emailMap = new Map((profiles ?? []).map(p => [p.id as string, p.email as string]))
  }

  const logs: AuditRow[] = rawLogs.map(l => ({
    id: l.id as string,
    actor_user_id: l.actor_user_id as string,
    action: l.action as string,
    target_type: l.target_type as string | null,
    target_id: l.target_id as string | null,
    before: l.before as Record<string, unknown> | null,
    after: l.after as Record<string, unknown> | null,
    note: l.note as string | null,
    created_at: l.created_at as string,
    actorEmail: emailMap.get(l.actor_user_id as string) ?? null,
  }))

  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-6">
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
        <h1 className="text-3xl font-black text-white tracking-tight">Audit Log</h1>
        <p className="text-zinc-500 text-sm mt-1">{logs.length} entries (most recent 200)</p>
      </div>
      <AuditClient logs={logs} />
    </div>
  )
}
