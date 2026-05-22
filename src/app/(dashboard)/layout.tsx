import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { type TrackOption } from '@/components/track-selector'
import { FALLBACK_TENANT } from '@/lib/constants/tenant'
import { DashboardLayoutClient } from '@/components/dashboard-layout-client'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  console.log('=== LAYOUT RUNNING ===')

  // Anon client — only used for session auth check
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  console.log('user:', user.id, user.email)

  // Service-role client — bypasses RLS for all data queries
  const adminClient = createAdminClient()

  // Exact query confirmed working via /api/debug/memberships:
  // tenant_memberships joined to tenants, filtered by profile_id + active status
  const { data: memberships, error: membershipsError } = await adminClient
    .from('tenant_memberships')
    .select('*, tenants(*)')
    .eq('profile_id', user.id)
    .eq('status', 'active')

  console.log('=== LAYOUT DEBUG ===')
  console.log('memberships raw:', JSON.stringify(memberships))
  console.log('memberships error:', membershipsError?.code, membershipsError?.message)
  console.log('=== END DEBUG ===')

  // Build TrackOption list from the joined membership rows
  const tracks: TrackOption[] = (memberships ?? []).flatMap(m => {
    const t = m.tenants as {
      id: string
      name: string
      track_type: string
      slug: string
    } | null
    if (!t) return []

    return [{
      id: t.id,
      name: t.name,
      track_type: t.track_type,
      primary_color: '#E03A2F',
    }]
  })

  // Fallback — if membership query returns nothing, hardcode The Handle
  // so development can continue while the query issue is investigated.
  if (tracks.length === 0) {
    console.log('=== USING FALLBACK TENANT (memberships empty) ===')
    tracks.push({ ...FALLBACK_TENANT })
  }

  console.log('final tracks:', JSON.stringify(tracks))

  const cookieStore = await cookies()
  const cookieTenantId = cookieStore.get('active_tenant_id')?.value ?? null
  const activeTenantId =
    cookieTenantId && tracks.some(t => t.id === cookieTenantId)
      ? cookieTenantId
      : (tracks[0]?.id ?? FALLBACK_TENANT.id)

  return (
    <DashboardLayoutClient userEmail={user.email} tracks={tracks} activeTenantId={activeTenantId}>
      {children}
    </DashboardLayoutClient>
  )
}
