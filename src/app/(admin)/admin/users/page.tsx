import { createAdminClient } from '@/lib/supabase/server'
import { UsersTable, type UserRow } from './users-table'

export default async function AdminUsersPage() {
  const admin = createAdminClient()

  const { data: rawProfiles } = await admin
    .from('profiles')
    .select('id, full_name, email, role, tenant_id, created_at')
    .order('created_at', { ascending: false })

  const profiles = rawProfiles ?? []
  const tenantIds = [...new Set(profiles.map((p) => p.tenant_id).filter(Boolean))]

  let tenantMap: Record<string, { name: string; slug: string }> = {}
  if (tenantIds.length > 0) {
    const { data: tenants } = await admin
      .from('tenants')
      .select('id, name, slug')
      .in('id', tenantIds as string[])
    for (const t of tenants ?? []) {
      tenantMap[t.id] = { name: t.name, slug: t.slug }
    }
  }

  const users: UserRow[] = profiles.map((p) => {
    const tenant = p.tenant_id ? tenantMap[p.tenant_id as string] : null
    return {
      id: p.id,
      fullName: p.full_name as string | null,
      email: p.email as string | null,
      role: p.role as string,
      trackName: tenant?.name ?? null,
      trackSlug: tenant?.slug ?? null,
      createdAt: p.created_at as string,
    }
  })

  // Count by role for stat cards
  const roleCounts: Record<string, number> = {}
  for (const u of users) {
    roleCounts[u.role] = (roleCounts[u.role] ?? 0) + 1
  }

  return (
    <div className="p-8">
      <UsersTable users={users} roleCounts={roleCounts} />
    </div>
  )
}
