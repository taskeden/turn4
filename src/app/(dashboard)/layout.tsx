import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/dashboard/events', label: 'Events' },
    { href: '/dashboard/karts', label: 'Kart Fleet' },
    { href: '/dashboard/drivers', label: 'Drivers' },
    { href: '/dashboard/classes', label: 'Classes' },
    { href: '/dashboard/points', label: 'Points' },
    { href: '/dashboard/financials', label: 'Financials' },
    { href: '/dashboard/settings', label: 'Settings' },
  ]

  return (
    <div className="min-h-screen bg-zinc-950 flex">
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 border-r border-zinc-800 flex flex-col">
        <div className="h-14 flex items-center px-5 border-b border-zinc-800">
          <span className="text-white font-bold text-lg tracking-tight">Turn4</span>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center px-3 py-2 rounded-lg text-sm text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-zinc-800">
          <p className="text-xs text-zinc-600 px-3">{user.email}</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}
