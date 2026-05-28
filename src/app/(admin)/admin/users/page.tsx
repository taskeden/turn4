import { createAdminClient, createClient } from '@/lib/supabase/server'
import { UsersTable, type UserRow } from './users-table'

export default async function AdminUsersPage() {
  const admin = createAdminClient()
  const client = await createClient()

  const [{ data: { user: currentUser } }, profilesRes, membershipsRes] = await Promise.all([
    client.auth.getUser(),
    admin
      .from('profiles')
      .select('id, first_name, last_name, email, role, created_at')
      .order('created_at', { ascending: false }),
    admin
      .from('tenant_memberships')
      .select('profile_id, tenant_id, tenants(id, name, slug)')
      .eq('status', 'active'),
  ])

  const profiles = profilesRes.data ?? []

  type MembershipRow = { profile_id: string; tenant_id: string; tenants: { id: string; name: string; slug: string } | null }
  const tenantByProfile: Record<string, { name: string; slug: string }> = {}
  for (const m of (membershipsRes.data ?? []) as unknown as MembershipRow[]) {
    if (m.tenants && !tenantByProfile[m.profile_id]) {
      tenantByProfile[m.profile_id] = { name: m.tenants.name, slug: m.tenants.slug }
    }
  }

  const users: UserRow[] = profiles.map((p) => {
    const tenant = tenantByProfile[p.id as string] ?? null
    return {
      id: p.id,
      fullName: p.first_name
        ? `${p.first_name} ${(p.last_name as string | null) ?? ''}`.trim()
        : null,
      email: p.email as string | null,
      role: p.role as string,
      trackName: tenant?.name ?? null,
      trackSlug: tenant?.slug ?? null,
      createdAt: p.created_at as string,
    }
  })

  const roleCounts: Record<string, number> = {}
  for (const u of users) {
    roleCounts[u.role] = (roleCounts[u.role] ?? 0) + 1
  }

  return (
    <div className="p-8">
      <UsersTable
        users={users}
        roleCounts={roleCounts}
        currentUserId={currentUser?.id ?? ''}
        currentUserEmail={currentUser?.email ?? ''}
      />
    </div>
  )
}
