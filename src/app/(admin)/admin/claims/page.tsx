import { createAdminClient } from '@/lib/supabase/server'
import { ClaimsClient } from './claims-client'

export type ClaimRow = {
  id: string
  status: string
  created_at: string
  decided_at: string | null
  driver_id: string
  requesting_user_id: string
  driverName: string
  claimantEmail: string | null
  claimantName: string
}

export default async function AdminClaimsPage() {
  const admin = createAdminClient()

  const { data: rawClaims } = await admin
    .from('profile_claims')
    .select('id, status, created_at, driver_id, requesting_user_id, decided_at')
    .order('created_at', { ascending: false })
    .limit(100)

  if (!rawClaims?.length) {
    return (
      <div className="p-8 max-w-5xl">
        <div className="mb-6">
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
          <h1 className="text-3xl font-black text-white tracking-tight">Driver Profile Claims</h1>
          <p className="text-zinc-500 text-sm mt-1">Review and approve driver profile ownership requests</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-12 text-center">
          <p className="text-zinc-500 text-sm font-medium">No claims on record</p>
          <p className="text-zinc-600 text-xs mt-1">Driver profile claims will appear here when drivers request to claim their profile</p>
        </div>
      </div>
    )
  }

  const driverIds = [...new Set(rawClaims.map(c => c.driver_id as string))]
  const userIds = [...new Set(rawClaims.map(c => c.requesting_user_id as string))]

  const [
    { data: drivers },
    { data: profiles },
  ] = await Promise.all([
    admin.from('drivers').select('id, first_name, last_name').in('id', driverIds),
    admin.from('profiles').select('id, first_name, last_name, email').in('id', userIds),
  ])

  const driverMap = new Map((drivers ?? []).map(d => [
    d.id as string,
    [d.first_name, d.last_name].filter(Boolean).join(' ') || 'Unknown Driver',
  ]))
  const profileMap = new Map((profiles ?? []).map(p => [
    p.id as string,
    { email: p.email as string | null, name: [p.first_name, p.last_name].filter(Boolean).join(' ') || '' },
  ]))

  const claims: ClaimRow[] = rawClaims.map(c => {
    const driverName = driverMap.get(c.driver_id as string) ?? c.driver_id as string
    const profile = profileMap.get(c.requesting_user_id as string)
    return {
      id: c.id as string,
      status: c.status as string,
      created_at: c.created_at as string,
      decided_at: c.decided_at as string | null,
      driver_id: c.driver_id as string,
      requesting_user_id: c.requesting_user_id as string,
      driverName,
      claimantEmail: profile?.email ?? null,
      claimantName: profile?.name ?? '',
    }
  })

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-6">
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
        <h1 className="text-3xl font-black text-white tracking-tight">Driver Profile Claims</h1>
        <p className="text-zinc-500 text-sm mt-1">
          {claims.filter(c => c.status === 'pending').length} pending ·{' '}
          {claims.length} total
        </p>
      </div>
      <ClaimsClient claims={claims} />
    </div>
  )
}
