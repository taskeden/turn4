import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import NavLinks from '@/components/nav-links'
import SignOutButton from '@/components/sign-out-button'
import TrackSelector, { type TrackOption } from '@/components/track-selector'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Query profile and memberships in parallel, using user.id directly for both.
  // Memberships are NOT gated on the profile query succeeding — user.id IS the profile_id.
  const [profileResult, membershipsResult] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, tenant_id, role')
      .eq('id', user.id)
      .single(),
    supabase
      .from('memberships')
      .select('tenant_id')
      .eq('profile_id', user.id)
      .eq('status', 'active'),
  ])

  const profile = profileResult.data
  const memberships = membershipsResult.data

  console.log('[dashboard/layout] user.id:', user.id)
  console.log('[dashboard/layout] profile:', profile, '| profileError:', profileResult.error?.message)
  console.log('[dashboard/layout] memberships:', memberships, '| membershipsError:', membershipsResult.error?.message)

  // Collect unique tenant IDs from profile home tenant + active memberships
  const tenantIds = Array.from(
    new Set(
      [
        profile?.tenant_id,
        ...(memberships?.map(m => m.tenant_id) ?? []),
      ].filter((id): id is string => !!id),
    ),
  )

  console.log('[dashboard/layout] tenantIds:', tenantIds)

  // Fetch tenant names and their primary_color from tenant_config
  const [tenantsResult, configsResult] = tenantIds.length > 0
    ? await Promise.all([
        supabase
          .from('tenants')
          .select('id, name, track_type, slug')
          .in('id', tenantIds),
        supabase
          .from('tenant_config')
          .select('tenant_id, config')
          .in('tenant_id', tenantIds),
      ])
    : [{ data: null, error: null }, { data: null, error: null }]

  console.log('[dashboard/layout] tenants:', tenantsResult.data, '| error:', tenantsResult.error?.message)
  console.log('[dashboard/layout] configs:', configsResult.data, '| error:', configsResult.error?.message)

  const configByTenant = Object.fromEntries(
    (configsResult.data ?? []).map(tc => [tc.tenant_id, tc.config as { primary_color?: string }]),
  )

  const tracks: TrackOption[] = (tenantsResult.data ?? []).map(t => ({
    id: t.id,
    name: t.name,
    track_type: t.track_type,
    primary_color: configByTenant[t.id]?.primary_color ?? '#E03A2F',
  }))

  // Determine active tenant from cookie, fall back to first available
  const cookieStore = await cookies()
  const cookieTenantId = cookieStore.get('active_tenant_id')?.value ?? null
  const activeTenantId =
    cookieTenantId && tracks.some(t => t.id === cookieTenantId)
      ? cookieTenantId
      : (tracks[0]?.id ?? null)

  return (
    <div className="min-h-screen bg-[#080808] flex">
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 flex flex-col bg-zinc-950 border-r border-white/[0.05]">

        {/* Turn4 wordmark */}
        <div className="h-16 flex items-center px-5 border-b border-white/[0.05]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#E03A2F] flex items-center justify-center flex-shrink-0 shadow-lg">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </div>
            <div>
              <div className="text-white font-black text-[17px] tracking-[0.12em] leading-none">TURN4</div>
              <div
                className="text-[8px] font-bold tracking-[0.22em] uppercase leading-none mt-1"
                style={{ color: '#E03A2F' }}
              >
                Racing Never Stops
              </div>
            </div>
          </div>
        </div>

        {/* Navigation — client component for active state */}
        <NavLinks />

        {/* User profile + sign out */}
        <div className="border-t border-white/[0.05] p-3 space-y-1">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700/50 flex items-center justify-center flex-shrink-0">
              <span className="text-[11px] font-black text-zinc-300 uppercase">
                {user.email?.[0] ?? '?'}
              </span>
            </div>
            <p className="text-xs text-zinc-500 truncate flex-1">{user.email}</p>
          </div>
          <SignOutButton />
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Top header bar */}
        <header className="h-14 flex items-center justify-between px-8 border-b border-white/[0.05] bg-zinc-950/60 flex-shrink-0">
          <TrackSelector tracks={tracks} activeTenantId={activeTenantId} />

          {/* Right: live status indicator */}
          <div className="flex items-center gap-2 text-xs text-zinc-600">
            <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
            No active session
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
