'use client'

import { useState, useEffect } from 'react'
import NavLinks from '@/components/nav-links'
import SignOutButton from '@/components/sign-out-button'
import TrackSelector, { type TrackOption } from '@/components/track-selector'
import { signOut } from '@/app/actions/auth'
import { stopImpersonation } from '@/app/actions/impersonate'

interface Props {
  userEmail: string | undefined
  tracks: TrackOption[]
  activeTenantId: string
  children: React.ReactNode
  impersonating?: string | null
}

const ArrowIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
  </svg>
)

const SignOutIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
  </svg>
)

export function DashboardLayoutClient({ userEmail, tracks, activeTenantId, children, impersonating }: Props) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!impersonating) {
      document.cookie = `active_tenant_id=${activeTenantId}; path=/; max-age=31536000; SameSite=Lax`
    }
  }, [activeTenantId, impersonating])

  return (
    <div className="min-h-screen bg-[#080808] flex">
      {/* ── Desktop / Tablet sidebar ─────────────────────────────── */}
      <aside className="hidden md:flex md:w-16 lg:w-60 flex-shrink-0 flex-col bg-zinc-950 border-r border-white/[0.05]">
        {/* Logo */}
        <div className="h-16 flex items-center justify-center lg:justify-start px-0 lg:px-5 border-b border-white/[0.05] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#22C55E] flex items-center justify-center flex-shrink-0 shadow-lg">
              <ArrowIcon className="w-4 h-4 text-white" />
            </div>
            <div className="hidden lg:block">
              <div className="text-white font-black text-[17px] tracking-[0.12em] leading-none">TURN4</div>
              <div className="text-[8px] font-bold tracking-[0.22em] uppercase leading-none mt-1" style={{ color: '#22C55E' }}>
                Racing Never Stops
              </div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <NavLinks />

        {/* Footer */}
        <div className="border-t border-white/[0.05] p-2 lg:p-3 space-y-1 flex-shrink-0">
          <div className="flex items-center justify-center lg:justify-start gap-3 lg:px-1 py-1">
            <div className="w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700/50 flex items-center justify-center flex-shrink-0">
              <span className="text-[11px] font-black text-zinc-300 uppercase">{userEmail?.[0] ?? '?'}</span>
            </div>
            <p className="text-xs text-zinc-500 truncate flex-1 hidden lg:block">{userEmail}</p>
          </div>
          {/* Responsive sign-out: icon-only on tablet, label on desktop */}
          <form action={signOut}>
            <button
              type="submit"
              title="Sign out"
              className="w-full flex items-center gap-3 justify-center lg:justify-start lg:px-3 py-2 rounded-lg text-sm text-zinc-600 hover:text-zinc-300 hover:bg-white/5 transition-colors"
            >
              <SignOutIcon className="w-4 h-4 flex-shrink-0" />
              <span className="hidden lg:inline">Sign out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* ── Mobile drawer backdrop ────────────────────────────────── */}
      {open && (
        <div
          className="fixed inset-0 z-40 md:hidden bg-black/60 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        />
      )}

      {/* ── Mobile drawer ─────────────────────────────────────────── */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-zinc-950 flex flex-col md:hidden transform transition-transform duration-200 ease-in-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Drawer header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-white/[0.05] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#22C55E] flex items-center justify-center flex-shrink-0 shadow-lg">
              <ArrowIcon className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-white font-black text-[17px] tracking-[0.12em] leading-none">TURN4</div>
              <div className="text-[8px] font-bold tracking-[0.22em] uppercase leading-none mt-1" style={{ color: '#22C55E' }}>
                Racing Never Stops
              </div>
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="flex items-center justify-center w-8 h-8 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
            aria-label="Close menu"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Drawer nav */}
        <NavLinks variant="drawer" onNavigate={() => setOpen(false)} />

        {/* Drawer footer */}
        <div className="border-t border-white/[0.05] p-3 space-y-1 flex-shrink-0">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700/50 flex items-center justify-center flex-shrink-0">
              <span className="text-[11px] font-black text-zinc-300 uppercase">{userEmail?.[0] ?? '?'}</span>
            </div>
            <p className="text-xs text-zinc-500 truncate flex-1">{userEmail}</p>
          </div>
          <SignOutButton />
        </div>
      </div>

      {/* ── Main content ──────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="relative h-14 flex items-center px-4 md:px-8 border-b border-white/[0.05] bg-zinc-950/60 flex-shrink-0">
          {/* Hamburger — mobile only */}
          <button
            className="relative z-10 md:hidden flex items-center justify-center w-9 h-9 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors flex-shrink-0"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>

          {/* Turn4 logo — mobile center */}
          <div className="absolute inset-0 flex items-center justify-center md:hidden pointer-events-none">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-[#22C55E] flex items-center justify-center">
                <ArrowIcon className="w-3 h-3 text-white" />
              </div>
              <span className="text-white font-black text-sm tracking-[0.12em]">TURN4</span>
            </div>
          </div>

          {/* TrackSelector — tablet/desktop */}
          <div className="hidden md:block flex-1">
            <TrackSelector tracks={tracks} activeTenantId={activeTenantId} />
          </div>

          {/* Status indicator — tablet/desktop */}
          <div className="hidden md:flex items-center gap-2 text-xs text-zinc-600 ml-auto">
            <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
            No active session
          </div>
        </header>

        {impersonating && (
          <div className="flex items-center justify-between gap-4 px-6 py-2.5 bg-amber-400/10 border-b border-amber-400/20 flex-shrink-0">
            <div className="flex items-center gap-2 text-xs text-amber-300 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
              Viewing as <span className="font-black">{impersonating}</span>
            </div>
            <form action={stopImpersonation}>
              <button
                type="submit"
                className="text-xs font-bold text-amber-300 hover:text-amber-100 border border-amber-400/30 hover:border-amber-400/60 rounded-md px-2.5 py-1 transition-colors flex-shrink-0"
              >
                Exit Impersonation →
              </button>
            </form>
          </div>
        )}
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  )
}
