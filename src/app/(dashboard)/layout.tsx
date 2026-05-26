import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { type TrackOption } from '@/components/track-selector'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'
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

  // Get the user's profile which has their tenant_id
  const { data: profile } = await adminClient
    .from('profiles')
    .select('tenant_id, role, full_name')
    .eq('id', user.id)
    .single()

  let tracks: TrackOption[] = []

  if (profile?.tenant_id) {
    const { data: tenant } = await adminClient
      .from('tenants')
      .select('id, name, track_type')
      .eq('id', profile.tenant_id as string)
      .single()

    if (tenant) {
      tracks = [{
        id: tenant.id as string,
        name: tenant.name as string,
        track_type: (tenant.track_type as string) ?? 'dirt_oval',
        primary_color: '#22C55E',
      }]
    }
  }

  // If profile has no tenant, fall back to the cookie or hardcoded default
  if (tracks.length === 0) {
    tracks = [{
      id: THE_HANDLE_TENANT_ID,
      name: 'YardKartz — The Handle',
      track_type: 'dirt_oval',
      primary_color: '#22C55E',
    }]
  }

  const cookieStore = await cookies()
  const cookieTenantId = cookieStore.get('active_tenant_id')?.value ?? null
  const activeTenantId =
    cookieTenantId && tracks.some(t => t.id === cookieTenantId)
      ? cookieTenantId
      : tracks[0].id

  return (
    <DashboardLayoutClient
      userEmail={user.email}
      tracks={tracks}
      activeTenantId={activeTenantId}
    >
      {children}
    </DashboardLayoutClient>
  )
}
