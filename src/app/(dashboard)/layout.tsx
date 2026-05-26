import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { type TrackOption } from '@/components/track-selector'
import { DashboardLayoutClient } from '@/components/dashboard-layout-client'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const adminClient = createAdminClient()

  const { data: profile } = await adminClient
    .from('profiles')
    .select('tenant_id, role, full_name')
    .eq('id', user.id)
    .single()

  const cookieStore = await cookies()

  // Check impersonation (admin only)
  const impersonatingId = cookieStore.get('impersonating_tenant_id')?.value ?? null
  const isAdmin = profile?.role === 'admin' || profile?.role === 'super_admin'
  const isImpersonating = isAdmin && !!impersonatingId

  // Platform admin with no impersonation has no business on /dashboard
  if (isAdmin && !isImpersonating) {
    redirect('/admin')
  }

  let tracks: TrackOption[] = []

  // If impersonating, load that tenant as the active track
  if (isImpersonating && impersonatingId) {
    const { data: impTenant } = await adminClient
      .from('tenants')
      .select('id, name, primary_color')
      .eq('id', impersonatingId)
      .single()

    if (impTenant) {
      tracks = [{
        id: impTenant.id as string,
        name: impTenant.name as string,
        track_type: 'kart_track',
        primary_color: (impTenant.primary_color as string | null) ?? '#22C55E',
      }]
    }
  }

  if (tracks.length === 0 && profile?.tenant_id) {
    const { data: tenant } = await adminClient
      .from('tenants')
      .select('id, name, primary_color')
      .eq('id', profile.tenant_id as string)
      .single()

    if (tenant) {
      tracks = [{
        id: tenant.id as string,
        name: tenant.name as string,
        track_type: 'kart_track',
        primary_color: (tenant.primary_color as string | null) ?? '#22C55E',
      }]
    }
  }

  // No track found and not impersonating — fall back to login
  if (tracks.length === 0) redirect('/login')

  const activeTenantId = isImpersonating
    ? impersonatingId!
    : (cookieStore.get('active_tenant_id')?.value ?? tracks[0].id)

  return (
    <DashboardLayoutClient
      userEmail={user.email}
      tracks={tracks}
      activeTenantId={activeTenantId}
      impersonating={isImpersonating ? tracks[0].name : null}
    >
      {children}
    </DashboardLayoutClient>
  )
}
