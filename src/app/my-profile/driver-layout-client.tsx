'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from '@/app/actions/auth'

const NAV = [
  { href: '/my-profile', label: 'My Profile', exact: true, icon: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )},
  { href: '/my-profile/edit', label: 'Edit Profile', exact: false, icon: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
    </svg>
  )},
  { href: '/tracks', label: 'Find Tracks', exact: true, icon: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
    </svg>
  )},
]

export function DriverLayoutClient({ children, userEmail }: { children: React.ReactNode; userEmail?: string }) {
  const pathname = usePathname()

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-56 flex-col bg-[#111111] border-r border-white/[0.05] z-30">
        <div className="h-14 flex items-center px-5 border-b border-white/[0.05] gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#E8651A] flex items-center justify-center flex-shrink-0">
            <span className="text-black font-black text-[11px]">T4</span>
          </div>
          <span className="font-black text-white text-sm tracking-tight">TURN4</span>
          <span className="ml-auto text-[9px] font-black tracking-wider uppercase text-[#E8651A] bg-[#E8651A]/10 border border-[#E8651A]/20 px-1.5 py-0.5 rounded">Driver</span>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-0.5">
          {NAV.map(item => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  active ? 'text-[#E8651A] bg-[#E8651A]/10' : 'text-zinc-500 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                {item.icon}
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="border-t border-white/[0.05] p-4 space-y-3">
          <p className="text-xs text-zinc-600 truncate">{userEmail}</p>
          <form action={signOut}>
            <button type="submit" className="text-xs text-zinc-700 hover:text-zinc-400 transition-colors flex items-center gap-2">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
              </svg>
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="md:hidden sticky top-0 z-40 border-b border-white/[0.05] bg-[#1A1A1A]/90 backdrop-blur-md">
        <div className="flex items-center justify-between px-4 h-12">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-[#E8651A] flex items-center justify-center">
              <span className="text-black font-black text-[10px]">T4</span>
            </div>
            <span className="text-xs font-black text-white">TURN4</span>
          </div>
          <div className="flex items-center gap-4">
            {NAV.slice(0, 2).map(item => (
              <Link key={item.href} href={item.href} className={`${(item.exact ? pathname === item.href : pathname.startsWith(item.href)) ? 'text-[#E8651A]' : 'text-zinc-500'}`}>
                {item.icon}
              </Link>
            ))}
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="md:ml-56">
        {children}
      </div>
    </div>
  )
}
