'use client'

import { createBrowserClient } from '@supabase/ssr'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

interface NavProfile {
  role: string
  firstName: string | null
  lastName: string | null
  driverId: string | null
  isDriver: boolean
}

interface TrackInfo {
  name: string
  slug: string
  color: string
}

interface CarInfo {
  carNumber: string
  color: string
}

interface PublicNavbarProps {
  currentPage?: 'tracks' | 'drivers' | 'results' | 'home'
}

export function PublicNavbar({ currentPage }: PublicNavbarProps) {
  const router = useRouter()
  const [profile, setProfile] = useState<NavProfile | null>(null)
  const [track, setTrack] = useState<TrackInfo | null>(null)
  const [car, setCar] = useState<CarInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  useEffect(() => {
    let cancelled = false

    async function loadAuth() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || cancelled) { setLoading(false); return }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('role, first_name, last_name, driver_id, is_driver')
        .eq('id', user.id)
        .single()

      if (!profileData || cancelled) { setLoading(false); return }

      const p: NavProfile = {
        role: profileData.role as string,
        firstName: profileData.first_name as string | null,
        lastName: profileData.last_name as string | null,
        driverId: profileData.driver_id as string | null,
        isDriver: !!(profileData.is_driver as boolean | null),
      }
      setProfile(p)

      if (p.role === 'track_admin' || p.role === 'staff') {
        const { data: membership } = await supabase
          .from('tenant_memberships')
          .select('tenants(name, slug, primary_color)')
          .eq('profile_id', user.id)
          .eq('status', 'active')
          .maybeSingle()

        if (!cancelled && membership) {
          const t = membership.tenants as unknown as { name: string; slug: string; primary_color: string | null } | null
          if (t) {
            setTrack({
              name: t.name,
              slug: t.slug,
              color: t.primary_color ?? '#E8651A',
            })
          }
        }
      }

      if ((p.role === 'driver' || p.isDriver) && p.driverId) {
        const { data: carData } = await supabase
          .from('cars')
          .select('car_number, color')
          .eq('driver_id', p.driverId)
          .eq('is_primary', true)
          .maybeSingle()

        if (!cancelled && carData) {
          setCar({
            carNumber: carData.car_number as string,
            color: (carData.color as string | null) ?? '#E8651A',
          })
        }
      }

      setLoading(false)
    }

    loadAuth()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setProfile(null)
        setTrack(null)
        setCar(null)
      } else if (event === 'SIGNED_IN') {
        loadAuth()
      }
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    function onOutsideClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', onOutsideClick)
    return () => document.removeEventListener('mousedown', onOutsideClick)
  }, [])

  async function handleSignOut() {
    await supabase.auth.signOut()
    setDropdownOpen(false)
    router.push('/')
    router.refresh()
  }

  // ── Avatar ──────────────────────────────────────────────────────────────

  function Avatar() {
    if (!profile) return null

    if (profile.role === 'super_admin') {
      return (
        <div className="w-9 h-9 rounded-full bg-green-600 flex items-center justify-center font-black text-sm text-white flex-shrink-0">
          A
        </div>
      )
    }

    if ((profile.role === 'track_admin' || profile.role === 'staff') && track) {
      const letter = track.name[0]?.toUpperCase() ?? 'T'
      return (
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center font-black text-sm text-black flex-shrink-0"
          style={{ background: track.color }}
        >
          {letter}
        </div>
      )
    }

    if (car) {
      return (
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center font-black text-xs flex-shrink-0"
          style={{ background: car.color, color: '#000' }}
        >
          #{car.carNumber}
        </div>
      )
    }

    const initials = `${profile.firstName?.[0] ?? ''}${profile.lastName?.[0] ?? ''}`.toUpperCase() || '?'
    return (
      <div className="w-9 h-9 rounded-full bg-[#E8651A] flex items-center justify-center font-black text-sm text-black flex-shrink-0">
        {initials}
      </div>
    )
  }

  // ── Dropdown contents ───────────────────────────────────────────────────

  function DropdownItems() {
    if (!profile) return null

    if (profile.role === 'super_admin') {
      return (
        <>
          <a href="/admin" className="block px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors">
            Admin Panel
          </a>
          <a href="/" target="_blank" rel="noopener" className="block px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors">
            View Site ↗
          </a>
          <div className="border-t border-white/[0.06] my-1" />
          <button
            onClick={handleSignOut}
            className="w-full text-left px-4 py-2.5 text-sm text-zinc-500 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            Sign Out
          </button>
        </>
      )
    }

    if (profile.role === 'track_admin' || profile.role === 'staff') {
      return (
        <>
          <a href="/dashboard" className="block px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.06] transition-colors">
            My Dashboard →
          </a>
          {track && (
            <a href={`/${track.slug}`} className="block px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors">
              My Track Page
            </a>
          )}
          <a href="/settings" className="block px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors">
            Settings
          </a>
          <div className="border-t border-white/[0.06] my-1" />
          <button
            onClick={handleSignOut}
            className="w-full text-left px-4 py-2.5 text-sm text-zinc-500 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            Sign Out
          </button>
        </>
      )
    }

    return (
      <>
        <a href="/my-profile" className="block px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.06] transition-colors">
          My Profile
        </a>
        <a href="/my-profile/edit" className="block px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors">
          Edit Profile
        </a>
        <a href="/tracks" className="block px-4 py-2.5 text-sm text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors">
          Find Tracks
        </a>
        <div className="border-t border-white/[0.06] my-1" />
        <button
          onClick={handleSignOut}
          className="w-full text-left px-4 py-2.5 text-sm text-zinc-500 hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          Sign Out
        </button>
      </>
    )
  }

  const isTrackAdmin = profile?.role === 'track_admin' || profile?.role === 'staff'

  return (
    <header className="border-b border-white/[0.05] bg-[#1A1A1A]/90 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-5 h-14 flex items-center justify-between gap-4">
        {/* Logo */}
        <a href="/" className="flex items-center gap-2 flex-shrink-0">
          <div className="w-7 h-7 rounded-lg bg-[#E8651A] flex items-center justify-center">
            <span className="text-black font-black text-[11px] tracking-tight">T4</span>
          </div>
          <span className="font-black text-white tracking-tight text-sm">TURN4</span>
        </a>

        {/* Center nav — hidden on mobile */}
        <nav className="hidden sm:flex items-center gap-6 text-sm text-zinc-500 flex-1 justify-center">
          <a href="/tracks" className={`hover:text-white transition-colors ${currentPage === 'tracks' ? 'text-white font-semibold' : ''}`}>
            Tracks
          </a>
          <a href="/drivers" className={`hover:text-white transition-colors ${currentPage === 'drivers' ? 'text-white font-semibold' : ''}`}>
            Drivers
          </a>
          <a href="/results" className={`hover:text-white transition-colors ${currentPage === 'results' ? 'text-white font-semibold' : ''}`}>
            Results
          </a>
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {loading ? (
            <div className="w-9 h-9 rounded-full bg-zinc-800 animate-pulse" />
          ) : profile ? (
            <>
              {/* Track admin: prominent dashboard button */}
              {isTrackAdmin && (
                <a
                  href="/dashboard"
                  className="hidden sm:flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-[#E8651A] text-white hover:bg-[#c0312a] transition-colors"
                >
                  Dashboard →
                </a>
              )}
              {/* Avatar + dropdown */}
              <div ref={dropdownRef} className="relative">
                <button
                  onClick={() => setDropdownOpen(v => !v)}
                  className="flex items-center gap-2 rounded-full focus:outline-none hover:opacity-80 transition-opacity"
                  aria-label="Account menu"
                >
                  <Avatar />
                </button>
                {dropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-52 bg-[#1A1A1A] border border-white/[0.08] rounded-xl shadow-xl overflow-hidden py-1 z-50">
                    {/* Header */}
                    <div className="px-4 py-2.5 border-b border-white/[0.06]">
                      <p className="text-xs font-bold text-white truncate">
                        {isTrackAdmin ? track?.name : `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() || 'My Account'}
                      </p>
                      <p className="text-[10px] text-zinc-600 capitalize mt-0.5">{profile.role.replace('_', ' ')}</p>
                    </div>
                    <DropdownItems />
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <a
                href="/login"
                className="text-xs font-bold text-zinc-400 hover:text-white border border-zinc-700 hover:border-zinc-500 px-4 py-1.5 rounded-lg transition-colors"
              >
                Sign In
              </a>
              <a
                href="/onboarding"
                className="hidden sm:block text-xs font-bold text-white bg-[#E8651A] hover:bg-[#c0312a] px-4 py-1.5 rounded-lg transition-colors"
              >
                Join
              </a>
            </>
          )}

          {/* Mobile hamburger */}
          <button
            className="sm:hidden p-2 text-zinc-400 hover:text-white transition-colors"
            onClick={() => setMobileMenuOpen(v => !v)}
            aria-label="Menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              }
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-white/[0.05] bg-[#1A1A1A] px-5 py-4 space-y-3">
          <a href="/tracks" className="block text-sm text-zinc-300 hover:text-white transition-colors py-1">Tracks</a>
          <a href="/drivers" className="block text-sm text-zinc-300 hover:text-white transition-colors py-1">Drivers</a>
          <a href="/results" className="block text-sm text-zinc-300 hover:text-white transition-colors py-1">Results</a>
          {isTrackAdmin && (
            <a href="/dashboard" className="block text-sm font-bold text-[#E8651A] py-1">Dashboard →</a>
          )}
          {!profile && (
            <div className="flex gap-3 pt-1">
              <a href="/login" className="text-sm font-bold text-zinc-300 hover:text-white transition-colors">Sign In</a>
              <a href="/onboarding" className="text-sm font-bold text-[#E8651A]">Join Free →</a>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
