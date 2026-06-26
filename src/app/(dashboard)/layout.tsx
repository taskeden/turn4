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
    .select('role')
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
        primary_color: (impTenant.primary_color as string | null) ?? '#ff5a1f',
      }]
    }
  }

  // Try active_tenant_id cookie (set during onboarding and track switching)
  const cookieActiveTenantId = cookieStore.get('active_tenant_id')?.value
  if (tracks.length === 0 && cookieActiveTenantId) {
    const { data: cookieTenant } = await adminClient
      .from('tenants')
      .select('id, name, primary_color')
      .eq('id', cookieActiveTenantId)
      .single()

    if (cookieTenant) {
      tracks = [{
        id: cookieTenant.id as string,
        name: cookieTenant.name as string,
        track_type: 'kart_track',
        primary_color: (cookieTenant.primary_color as string | null) ?? '#ff5a1f',
      }]
    }
  }

  // Fallback: look up any membership — no role or status filter, covers broken onboarding states
  if (tracks.length === 0) {
    const { data: membership } = await adminClient
      .from('tenant_memberships')
      .select('tenant_id, tenants(id, name, primary_color)')
      .eq('profile_id', user.id)
      .maybeSingle()

    const t = (membership?.tenants as unknown as { id: string; name: string; primary_color: string | null } | null)
    if (t) {
      tracks = [{ id: t.id, name: t.name, track_type: 'kart_track', primary_color: t.primary_color ?? '#ff5a1f' }]
    }
  }

  // No track found — send to onboarding to finish setup (avoids /login → middleware → / loop)
  if (tracks.length === 0) {
    redirect('/onboarding')
  }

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
