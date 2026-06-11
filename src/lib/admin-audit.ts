import { createAdminClient, createClient } from '@/lib/supabase/server'

interface AuditParams {
  action: string
  targetType?: string
  targetId?: string
  before?: object
  after?: object
  note?: string
}

export async function requireSuperAdmin(): Promise<string> {
  const client = await createClient()
  const { data: { user } } = await client.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  const admin = createAdminClient()
  const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'super_admin') throw new Error('Forbidden')
  return user.id
}

export async function auditLog(actorUserId: string, params: AuditParams): Promise<void> {
  const admin = createAdminClient()
  await admin.from('admin_audit_log').insert({
    actor_user_id: actorUserId,
    action: params.action,
    target_type: params.targetType ?? null,
    target_id: params.targetId ?? null,
    before: params.before ?? null,
    after: params.after ?? null,
    note: params.note ?? null,
  } as object)
}
