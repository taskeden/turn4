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
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const admin = createAdminClient()

  // ── Step 1: get the user's profile ──────────────────────────────────────────
  const { data: profile, error: profileErr } = await admin
    .from('profiles')
    .select('id, tenant_id, role')
    .eq('id', user.id)
    .single()

  console.log('[layout] user.id:', user.id)
  console.log('[layout] profile:', JSON.stringify(profile), '| err:', profileErr?.code, profileErr?.message)

  // ── Step 2: resolve tenantIds ────────────────────────────────────────────────
  // Path A — profile.tenant_id (track admins; always try this first)
  const tenantIdsSet = new Set<string>()
  if (profile?.tenant_id) tenantIdsSet.add(profile.tenant_id)

  // Path B — tenant_memberships (actual table name confirmed by user)
  const { data: tmRows, error: tmErr } = await admin
    .from('tenant_memberships')
    .select('tenant_id')
    .eq('profile_id', user.id)
    .eq('status', 'active')
  console.log('[layout] tenant_memberships:', JSON.stringify(tmRows), '| err:', tmErr?.code, tmErr?.message)
  tmRows?.forEach(r => r.tenant_id && tenantIdsSet.add(r.tenant_id))

  // Path C — memberships (fallback in case table name differs)
  const { data: mRows, error: mErr } = await admin
    .from('memberships')
    .select('tenant_id')
    .eq('profile_id', user.id)
    .eq('status', 'active')
  console.log('[layout] memberships:', JSON.stringify(mRows), '| err:', mErr?.code, mErr?.message)
  mRows?.forEach(r => r.tenant_id && tenantIdsSet.add(r.tenant_id))

  const tenantIds = Array.from(tenantIdsSet)
  console.log('[layout] tenantIds:', tenantIds)

  // ── Step 3: fetch tenant rows + configs ──────────────────────────────────────
  let tracks: TrackOption[] = []

  if (tenantIds.length > 0) {
    const [{ data: tenants, error: tErr }, { data: configs, error: cErr }] = await Promise.all([
      admin.from('tenants').select('id, name, track_type').in('id', tenantIds),
      admin.from('tenant_config').select('tenant_id, config').in('tenant_id', tenantIds),
    ])
    console.log('[layout] tenants:', JSON.stringify(tenants), '| err:', tErr?.code, tErr?.message)
    console.log('[layout] configs:', JSON.stringify(configs), '| err:', cErr?.code, cErr?.message)

    const configMap = Object.fromEntries(
      (configs ?? []).map(c => [c.tenant_id, (c.config as { primary_color?: string } | null)?.primary_color ?? '#E03A2F'])
    )

    tracks = (tenants ?? []).map(t => ({
      id: t.id,
      name: t.name,
      track_type: t.track_type,
      primary_color: configMap[t.id] ?? '#E03A2F',
    }))
  }

  console.log('[layout] final tracks:', JSON.stringify(tracks))

  const cookieStore = await cookies()
  const cookieTenantId = cookieStore.get('active_tenant_id')?.value ?? null
  const activeTenantId =
    cookieTenantId && tracks.some(t => t.id === cookieTenantId)
      ? cookieTenantId
      : (tracks[0]?.id ?? null)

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
