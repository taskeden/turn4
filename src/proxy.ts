import { createServerClient } from '@supabase/ssr'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'

const DASHBOARD_PREFIXES = [
  '/dashboard',
  '/events',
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

function makeRedirect(to: string, request: NextRequest, supabaseResponse: NextResponse) {
  const res = NextResponse.redirect(new URL(to, request.url))
  supabaseResponse.cookies.getAll().forEach(c => res.cookies.set(c.name, c.value))
  return res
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

  // ── Unauthenticated ──────────────────────────────────────────────────────────
  if (!user) {
    if (isPublicRoute(pathname)) return supabaseResponse
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('next', pathname)
    return makeRedirect(loginUrl.toString(), request, supabaseResponse)
  }

  // ── Authenticated: fetch role using service key (bypasses RLS) ──────────────
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  let role: string | undefined
  if (supabaseUrl && serviceKey) {
    const db = createServiceClient(supabaseUrl, serviceKey)
    const { data: profile } = await db
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()
    role = profile?.role as string | undefined
  }

  // ── Platform admin → lives at /admin ────────────────────────────────────────
  if (role === 'admin') {
    // Allow API routes through
    if (pathname.startsWith('/api/')) return supabaseResponse
    // Admin is already on an admin route — allow through
    if (pathname.startsWith('/admin')) return supabaseResponse
    // Auth pages and home → send to admin
    if (pathname === '/login' || pathname === '/signup' || pathname === '/') {
      return makeRedirect('/admin', request, supabaseResponse)
    }
    // Dashboard routes — admin may be impersonating a track
    const isImpersonating = request.cookies.has('impersonating_tenant_id')
    if (pathname.startsWith('/dashboard') || isDashboardRoute(pathname)) {
      if (isImpersonating) return supabaseResponse
      return makeRedirect('/admin', request, supabaseResponse)
    }
    // Public routes — allow through
    if (isPublicRoute(pathname)) return supabaseResponse
    return supabaseResponse
  }

  // ── Driver → lives at /my-profile ────────────────────────────────────────────
  if (role === 'driver') {
    if (pathname === '/login' || pathname === '/signup') {
      return makeRedirect('/my-profile', request, supabaseResponse)
    }
    if (pathname.startsWith('/dashboard') || pathname.startsWith('/admin')) {
      return makeRedirect('/my-profile', request, supabaseResponse)
    }
    if (isPublicRoute(pathname)) return supabaseResponse
    if (isDashboardRoute(pathname)) return supabaseResponse
    return supabaseResponse
  }

  // ── Track admin / staff / fan → dashboard ───────────────────────────────────
  if (pathname === '/login' || pathname === '/signup') {
    return makeRedirect('/dashboard', request, supabaseResponse)
  }
  if (isPublicRoute(pathname)) return supabaseResponse
  if (!isDashboardRoute(pathname)) return supabaseResponse
  // Protected dashboard routes — user is authenticated, allow through
  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
