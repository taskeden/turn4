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
  console.log('=== LAYOUT RUNNING ===')

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  console.log('=== LAYOUT DEBUG ===')
  console.log('user:', user?.id, user?.email)
  console.log('SUPABASE_SERVICE_ROLE_KEY set:', !!process.env.SUPABASE_SERVICE_ROLE_KEY)
  console.log('NEXT_PUBLIC_SUPABASE_URL set:', !!process.env.NEXT_PUBLIC_SUPABASE_URL)

  if (!user) {
    console.log('=== NO USER — REDIRECTING ===')
    redirect('/login')
  }

  // Admin client — service role key, bypasses RLS
  let admin: ReturnType<typeof createAdminClient>
  try {
    admin = createAdminClient()
    console.log('admin client created OK')
  } catch (e) {
    console.error('=== ADMIN CLIENT FAILED:', e)
    // Fall back to anon client so the layout doesn't crash
    admin = supabase as unknown as ReturnType<typeof createAdminClient>
  }

  // ── Profile ──────────────────────────────────────────────────────────────────
  const { data: profile, error: profileErr } = await admin
    .from('profiles')
    .select('id, tenant_id, role')
    .eq('id', user.id)
    .single()

  console.log('profile:', JSON.stringify(profile))
  console.log('profileErr:', profileErr?.code, profileErr?.message)

  // ── tenant_memberships ───────────────────────────────────────────────────────
  const { data: tmRows, error: tmErr } = await admin
    .from('tenant_memberships')
    .select('*')
    .eq('profile_id', user.id)

  console.log('tenant_memberships (all statuses):', JSON.stringify(tmRows))
  console.log('tenant_memberships error:', tmErr?.code, tmErr?.message)

  // ── memberships (alternate table name) ───────────────────────────────────────
  const { data: mRows, error: mErr } = await admin
    .from('memberships')
    .select('*')
    .eq('profile_id', user.id)

  console.log('memberships (all statuses):', JSON.stringify(mRows))
  console.log('memberships error:', mErr?.code, mErr?.message)

  console.log('=== END DEBUG ===')

  // ── Resolve tenant IDs from all sources ──────────────────────────────────────
  const tenantIdsSet = new Set<string>()
  if (profile?.tenant_id) tenantIdsSet.add(profile.tenant_id)
  tmRows?.forEach(r => r.tenant_id && tenantIdsSet.add(r.tenant_id))
  mRows?.forEach(r => r.tenant_id && tenantIdsSet.add(r.tenant_id))

  const tenantIds = Array.from(tenantIdsSet)
  console.log('tenantIds:', tenantIds)

  // ── Fetch tenants + configs ───────────────────────────────────────────────────
  let tracks: TrackOption[] = []

  if (tenantIds.length > 0) {
    const [{ data: tenants, error: tErr }, { data: configs, error: cErr }] = await Promise.all([
      admin.from('tenants').select('id, name, track_type').in('id', tenantIds),
      admin.from('tenant_config').select('tenant_id, config').in('tenant_id', tenantIds),
    ])
    console.log('tenants:', JSON.stringify(tenants), '| err:', tErr?.message)
    console.log('configs:', JSON.stringify(configs), '| err:', cErr?.message)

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

  console.log('final tracks:', JSON.stringify(tracks))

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
