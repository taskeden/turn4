import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import NavLinks from '@/components/nav-links'
import SignOutButton from '@/components/sign-out-button'
import TrackSelector, { type TrackOption } from '@/components/track-selector'
import { FALLBACK_TENANT } from '@/lib/constants/tenant'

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
    .select('*, tenants(*, tenant_config(*))')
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
      tenant_config: { config: { primary_color?: string } }[] | null
    } | null
    if (!t) return []

    const cfg = Array.isArray(t.tenant_config) ? t.tenant_config[0]?.config : null

    return [{
      id: t.id,
      name: t.name,
      track_type: t.track_type,
      primary_color: cfg?.primary_color ?? '#E03A2F',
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
    <div className="min-h-screen bg-[#080808] flex">
      <aside className="w-60 flex-shrink-0 flex flex-col bg-zinc-950 border-r border-white/[0.05]">
        <div className="h-16 flex items-center px-5 border-b border-white/[0.05]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#E03A2F] flex items-center justify-center flex-shrink-0 shadow-lg">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </div>
            <div>
              <div className="text-white font-black text-[17px] tracking-[0.12em] leading-none">TURN4</div>
              <div className="text-[8px] font-bold tracking-[0.22em] uppercase leading-none mt-1" style={{ color: '#E03A2F' }}>
                Racing Never Stops
              </div>
            </div>
          </div>
        </div>
        <NavLinks />
        <div className="border-t border-white/[0.05] p-3 space-y-1">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700/50 flex items-center justify-center flex-shrink-0">
              <span className="text-[11px] font-black text-zinc-300 uppercase">{user.email?.[0] ?? '?'}</span>
            </div>
            <p className="text-xs text-zinc-500 truncate flex-1">{user.email}</p>
          </div>
          <SignOutButton />
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 flex items-center justify-between px-8 border-b border-white/[0.05] bg-zinc-950/60 flex-shrink-0">
          <TrackSelector tracks={tracks} activeTenantId={activeTenantId} />
          <div className="flex items-center gap-2 text-xs text-zinc-600">
            <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
            No active session
          </div>
        </header>
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  )
}
