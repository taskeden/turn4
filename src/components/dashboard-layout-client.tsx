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

const FlagIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M4 4v16M4 4l10 3-10 3V4zm0 6l10 3-10 3V10z" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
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
    <div className="min-h-screen bg-asphalt flex">
      {/* Desktop / Tablet sidebar */}
      <aside className="hidden md:flex md:w-16 lg:w-64 flex-shrink-0 flex-col border-r border-white/[0.06]" style={{ background: '#111111' }}>
        {/* Logo */}
        <div className="h-16 flex items-center justify-center lg:justify-start px-0 lg:px-5 border-b border-white/[0.06] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded flex items-center justify-center flex-shrink-0"
              style={{ background: '#E8651A' }}
            >
              <span className="font-display text-white text-lg leading-none">T4</span>
            </div>
            <div className="hidden lg:block">
              <div className="font-display text-chalk text-2xl leading-none tracking-wide">TURN4</div>
              <div className="text-[9px] font-bold tracking-[0.28em] uppercase leading-none mt-0.5" style={{ color: '#E8651A' }}>
                Racing Never Stops
              </div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <NavLinks />

        {/* Race Night CTA — desktop */}
        <div className="hidden lg:block px-3 pb-3">
          <a
            href="/race-night"
            className="flex items-center justify-center gap-2 w-full py-3 rounded font-display text-white text-xl tracking-wide transition-all hover:brightness-110 active:scale-95"
            style={{ background: '#E8651A' }}
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z" />
            </svg>
            RACE NIGHT
          </a>
        </div>

        {/* Footer */}
        <div className="border-t border-white/[0.06] p-2 lg:p-3 space-y-1 flex-shrink-0">
          <div className="flex items-center justify-center lg:justify-start gap-3 lg:px-1 py-1">
            <div className="w-7 h-7 rounded flex items-center justify-center flex-shrink-0" style={{ background: '#2D2D2D', border: '1px solid rgba(232,101,26,0.3)' }}>
              <span className="text-[11px] font-black uppercase" style={{ color: '#E8651A' }}>{userEmail?.[0] ?? '?'}</span>
            </div>
            <p className="text-xs truncate flex-1 hidden lg:block" style={{ color: '#E8E0D0', opacity: 0.5 }}>{userEmail}</p>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              title="Sign out"
              className="w-full flex items-center gap-3 justify-center lg:justify-start lg:px-3 py-2 rounded text-sm transition-colors hover:bg-white/5"
              style={{ color: '#E8E0D0', opacity: 0.4 }}
            >
              <SignOutIcon className="w-4 h-4 flex-shrink-0" />
              <span className="hidden lg:inline">Sign out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile drawer backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 md:hidden"
          style={{ background: 'rgba(0,0,0,0.75)' }}
          onClick={() => setOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 flex flex-col md:hidden transform transition-transform duration-200 ease-in-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ background: '#111111' }}
      >
        {/* Drawer header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-white/[0.06] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded flex items-center justify-center flex-shrink-0" style={{ background: '#E8651A' }}>
              <span className="font-display text-white text-lg leading-none">T4</span>
            </div>
            <div>
              <div className="font-display text-chalk text-2xl leading-none">TURN4</div>
              <div className="text-[9px] font-bold tracking-[0.28em] uppercase leading-none mt-0.5" style={{ color: '#E8651A' }}>
                Racing Never Stops
              </div>
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="flex items-center justify-center w-8 h-8 rounded text-chalk/40 hover:text-chalk hover:bg-white/5 transition-colors"
            aria-label="Close menu"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Drawer nav */}
        <NavLinks variant="drawer" onNavigate={() => setOpen(false)} />

        {/* Race Night CTA — drawer */}
        <div className="px-3 pb-3">
          <a
            href="/race-night"
            className="flex items-center justify-center gap-2 w-full py-3 rounded font-display text-white text-xl tracking-wide"
            style={{ background: '#E8651A' }}
            onClick={() => setOpen(false)}
          >
            RACE NIGHT
          </a>
        </div>

        {/* Drawer footer */}
        <div className="border-t border-white/[0.06] p-3 space-y-1 flex-shrink-0">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-7 h-7 rounded flex items-center justify-center flex-shrink-0" style={{ background: '#2D2D2D' }}>
              <span className="text-[11px] font-black uppercase" style={{ color: '#E8651A' }}>{userEmail?.[0] ?? '?'}</span>
            </div>
            <p className="text-xs truncate flex-1" style={{ color: '#E8E0D0', opacity: 0.5 }}>{userEmail}</p>
          </div>
          <SignOutButton />
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="relative h-14 flex items-center px-4 md:px-6 border-b border-white/[0.06] flex-shrink-0" style={{ background: '#111111' }}>
          {/* Hamburger — mobile */}
          <button
            className="relative z-10 md:hidden flex items-center justify-center w-9 h-9 rounded text-chalk/40 hover:text-chalk hover:bg-white/5 transition-colors flex-shrink-0"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>

          {/* Logo — mobile center */}
          <div className="absolute inset-0 flex items-center justify-center md:hidden pointer-events-none">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded flex items-center justify-center" style={{ background: '#E8651A' }}>
                <span className="font-display text-white text-sm leading-none">T4</span>
              </div>
              <span className="font-display text-chalk text-xl tracking-wide">TURN4</span>
            </div>
          </div>

          {/* TrackSelector — desktop */}
          <div className="hidden md:block flex-1">
            <TrackSelector tracks={tracks} activeTenantId={activeTenantId} />
          </div>

          {/* Race Night — mobile quick access */}
          <div className="ml-auto md:hidden">
            <a
              href="/race-night"
              className="flex items-center gap-1 px-3 py-1.5 rounded text-xs font-black text-white"
              style={{ background: '#E8651A' }}
            >
              RACE
            </a>
          </div>

          {/* Status — desktop */}
          <div className="hidden md:flex items-center gap-2 text-xs ml-auto" style={{ color: '#E8E0D0', opacity: 0.35 }}>
            <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#2D2D2D' }} />
            No active session
          </div>
        </header>

        {impersonating && (
          <div className="flex items-center justify-between gap-4 px-6 py-2.5 border-b border-racing-yellow/20 flex-shrink-0" style={{ background: 'rgba(245,197,24,0.08)' }}>
            <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: '#F5C518' }}>
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: '#F5C518' }} />
              Viewing as <span className="font-black">{impersonating}</span>
            </div>
            <form action={stopImpersonation}>
              <button
                type="submit"
                className="text-xs font-bold px-2.5 py-1 rounded transition-colors flex-shrink-0"
                style={{ color: '#F5C518', border: '1px solid rgba(245,197,24,0.3)' }}
              >
                Exit Impersonation →
              </button>
            </form>
          </div>
        )}
        <main className="flex-1 overflow-auto bg-asphalt">{children}</main>
      </div>
    </div>
  )
}
