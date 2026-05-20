import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import NavLinks from '@/components/nav-links'
import SignOutButton from '@/components/sign-out-button'

const TRACK_TYPE_LABELS: Record<string, string> = {
  go_kart: 'Go Kart Track',
  dirt_oval: 'Dirt Oval',
  asphalt_oval: 'Asphalt Oval',
  drag_strip: 'Drag Strip',
  road_course: 'Road Course',
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: tenant } = await supabase
    .from('tenants')
    .select('name, track_type, slug')
    .single()

  const trackLabel = tenant?.track_type
    ? (TRACK_TYPE_LABELS[tenant.track_type] ?? tenant.track_type)
    : null

  return (
    <div className="min-h-screen bg-[#080808] flex">
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 flex flex-col bg-zinc-950 border-r border-white/[0.05]">

        {/* Turn4 wordmark */}
        <div className="h-16 flex items-center px-5 border-b border-white/[0.05]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#E03A2F] flex items-center justify-center flex-shrink-0 shadow-lg">
              {/* Racing turn/corner indicator */}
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
          {/* Track selector */}
          <div className="flex items-center gap-2 bg-zinc-900 border border-white/[0.07] rounded-lg px-3 py-2 cursor-default">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
            <span className="text-sm font-semibold text-white">
              {tenant?.name ?? 'My Track'}
            </span>
            {trackLabel && (
              <span className="text-xs text-zinc-600 border-l border-zinc-800 pl-2 ml-1">
                {trackLabel}
              </span>
            )}
            <svg
              className="w-3 h-3 text-zinc-600 ml-1"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </div>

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
