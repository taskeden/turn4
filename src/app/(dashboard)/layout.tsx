import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/service'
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
  // Anon client — only used for auth.getUser() (reads the session cookie)
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (!user) {
    console.log('[layout] no user, authError:', authError?.message)
    redirect('/login')
  }

  // Admin (service role) client — bypasses RLS for server-side data reads
  const admin = createAdminClient()

  // Fetch profile + memberships in parallel.
  // Memberships join to tenants and tenant_config in one round-trip.
  const [profileResult, membershipsResult] = await Promise.all([
    admin
      .from('profiles')
      .select('id, tenant_id, role')
      .eq('id', user.id)
      .single(),
    admin
      .from('tenant_memberships')
      .select('tenant_id, tenants(id, name, track_type, slug, tenant_config(config))')
      .eq('profile_id', user.id)
      .eq('status', 'active'),
  ])

  console.log('[layout] user.id:', user.id)
  console.log('[layout] profile:', JSON.stringify(profileResult.data), '| err:', profileResult.error?.message)
  console.log('[layout] memberships:', JSON.stringify(membershipsResult.data), '| err:', membershipsResult.error?.message)

  // Build the track list from memberships (primary source)
  type TenantJoin = {
    id: string
    name: string
    track_type: string
    slug: string
    tenant_config: { config: { primary_color?: string } }[] | { config: { primary_color?: string } } | null
  }

  const membershipTracks: TrackOption[] = (membershipsResult.data ?? []).flatMap(m => {
    // Supabase may return the joined tenant as an object (many-to-one) or array depending on FK direction
    const raw = (m as unknown as { tenants: TenantJoin | TenantJoin[] | null }).tenants
    const t: TenantJoin | null = Array.isArray(raw) ? (raw[0] ?? null) : raw
    if (!t) return []

    // tenant_config is a one-to-many join so it comes back as an array
    const cfg = Array.isArray(t.tenant_config)
      ? t.tenant_config[0]?.config
      : t.tenant_config?.config

    return [{
      id: t.id,
      name: t.name,
      track_type: t.track_type,
      primary_color: cfg?.primary_color ?? '#E03A2F',
    }]
  })

  // Fallback: if the user has no memberships but their profile has a tenant_id,
  // load that tenant directly so the dashboard isn't empty for admins.
  let tracks = membershipTracks
  if (tracks.length === 0 && profileResult.data?.tenant_id) {
    const profileTenantId = profileResult.data.tenant_id
    const [tenantResult, configResult] = await Promise.all([
      admin.from('tenants').select('id, name, track_type, slug').eq('id', profileTenantId).single(),
      admin.from('tenant_config').select('config').eq('tenant_id', profileTenantId).single(),
    ])
    console.log('[layout] fallback tenant:', JSON.stringify(tenantResult.data), '| err:', tenantResult.error?.message)
    if (tenantResult.data) {
      const cfg = configResult.data?.config as { primary_color?: string } | null
      tracks = [{
        id: tenantResult.data.id,
        name: tenantResult.data.name,
        track_type: tenantResult.data.track_type,
        primary_color: cfg?.primary_color ?? '#E03A2F',
      }]
    }
  }

  console.log('[layout] final tracks:', JSON.stringify(tracks))

  // Active tenant: prefer cookie, fall back to first track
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
        <header className="h-14 flex items-center justify-between px-8 border-b border-white/[0.05] bg-zinc-950/60 flex-shrink-0">
          <TrackSelector tracks={tracks} activeTenantId={activeTenantId} />

          <div className="flex items-center gap-2 text-xs text-zinc-600">
            <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
            No active session
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
