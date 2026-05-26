import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const DASHBOARD_PREFIXES = [
  '/dashboard',
  '/events',
  '/drivers',
  '/classes',
  '/points',
  '/financials',
  '/settings',
  '/race-night',
  '/profile',
  '/admin',
  '/karts',
]

function isDashboardRoute(pathname: string): boolean {
  return DASHBOARD_PREFIXES.some(
    prefix => pathname === prefix || pathname.startsWith(prefix + '/'),
  )
}

function isPublicRoute(pathname: string): boolean {
  if (pathname === '/') return true
  if (pathname === '/login') return true
  if (pathname === '/signup') return true
  if (pathname.startsWith('/onboarding')) return true
  if (pathname.startsWith('/api/v1/')) return true
  if (pathname.startsWith('/api/auth/')) return true
  if (pathname.startsWith('/api/search')) return true
  if (pathname.startsWith('/api/live/')) return true
  if (pathname.startsWith('/api/timing/')) return true
  if (pathname.startsWith('/driver/')) return true
  // Every non-dashboard route is a public track/fan page
  if (!isDashboardRoute(pathname)) return true
  return false
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !supabaseKey) {
    console.error('[proxy] MISSING ENV VARS')
  }

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    supabaseUrl!,
    supabaseKey!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  const { data: { user } } = await supabase.auth.getUser()

  // Logged-in user on auth pages → send to dashboard
  if (user && (pathname === '/login' || pathname === '/signup')) {
    const redirect = NextResponse.redirect(new URL('/dashboard', request.url))
    supabaseResponse.cookies.getAll().forEach(c => redirect.cookies.set(c.name, c.value))
    return redirect
  }

  // Public routes → always allow through, no auth required
  if (isPublicRoute(pathname)) {
    return supabaseResponse
  }

  // Protected routes → require auth
  if (!user) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('next', pathname)
    const redirect = NextResponse.redirect(loginUrl)
    supabaseResponse.cookies.getAll().forEach(c => redirect.cookies.set(c.name, c.value))
    return redirect
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
