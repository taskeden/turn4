import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Step 1 — always let static/API requests through immediately
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/public/')
  ) {
    return NextResponse.next()
  }

  // Step 2 — create SSR Supabase client and refresh session cookies
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  const supabaseResponse = NextResponse.next({ request })
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        )
      },
    },
  })

  const { data: { user } } = await supabase.auth.getUser()

  // Step 3 — define public routes (never require login)
  const isPublicRoute =
    pathname === '/' ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname.startsWith('/onboarding') ||
    pathname.startsWith('/drivers/join') ||
    pathname.startsWith('/drivers/onboarding') ||
    pathname.startsWith('/tracks') ||
    pathname.startsWith('/results') ||
    pathname.startsWith('/api/v1/') ||
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/api/search') ||
    pathname.startsWith('/api/live/') ||
    pathname.startsWith('/api/timing/')

  // Step 4 — unauthenticated on a protected route → login
  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', pathname)
    const redirect = NextResponse.redirect(url)
    supabaseResponse.cookies.getAll().forEach(c => redirect.cookies.set(c.name, c.value))
    return redirect
  }

  // Step 5 — unauthenticated on public route → let through
  if (!user) {
    return supabaseResponse
  }

  // Step 6 — authenticated: fetch role via service key (bypasses RLS)
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  let role: string | undefined

  if (serviceKey) {
    const db = createClient(supabaseUrl, serviceKey)
    const { data: profile } = await db
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()
    role = profile?.role as string | undefined
  }

  // Step 7 — route by role

  // PLATFORM ADMIN (role = 'admin' or 'super_admin')
  if (role === 'admin' || role === 'super_admin') {
    // Already on /admin — let through, no redirect (prevents loop)
    if (pathname.startsWith('/admin')) {
      return supabaseResponse
    }
    // Auth pages or home → send to admin
    if (pathname === '/login' || pathname === '/signup' || pathname === '/') {
      const url = request.nextUrl.clone()
      url.pathname = '/admin'
      const redirect = NextResponse.redirect(url)
      supabaseResponse.cookies.getAll().forEach(c => redirect.cookies.set(c.name, c.value))
      return redirect
    }
    // Dashboard routes → redirect to admin (unless impersonating a track)
    const isImpersonating = request.cookies.has('impersonating_tenant_id')
    if (
      pathname.startsWith('/dashboard') ||
      pathname.startsWith('/events') ||
      pathname.startsWith('/race-night') ||
      pathname.startsWith('/points') ||
      pathname.startsWith('/financials') ||
      pathname.startsWith('/settings') ||
      pathname.startsWith('/classes') ||
      pathname.startsWith('/karts') ||
      pathname.startsWith('/profile')
    ) {
      if (isImpersonating) return supabaseResponse
      const url = request.nextUrl.clone()
      url.pathname = '/admin'
      const redirect = NextResponse.redirect(url)
      supabaseResponse.cookies.getAll().forEach(c => redirect.cookies.set(c.name, c.value))
      return redirect
    }
    // Public pages, track pages, etc. — admin can browse freely
    return supabaseResponse
  }

  // TRACK ADMIN / STAFF
  if (role === 'track_admin' || role === 'staff') {
    // Block access to /admin
    if (pathname.startsWith('/admin')) {
      const url = request.nextUrl.clone()
      url.pathname = '/'
      const redirect = NextResponse.redirect(url)
      supabaseResponse.cookies.getAll().forEach(c => redirect.cookies.set(c.name, c.value))
      return redirect
    }
    // Auth pages → send to dashboard home
    if (pathname === '/login' || pathname === '/signup') {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard'
      const redirect = NextResponse.redirect(url)
      supabaseResponse.cookies.getAll().forEach(c => redirect.cookies.set(c.name, c.value))
      return redirect
    }
    // Everything else — let through
    return supabaseResponse
  }

  // DRIVER
  if (role === 'driver') {
    if (pathname === '/login' || pathname === '/signup') {
      const url = request.nextUrl.clone()
      url.pathname = '/my-profile'
      const redirect = NextResponse.redirect(url)
      supabaseResponse.cookies.getAll().forEach(c => redirect.cookies.set(c.name, c.value))
      return redirect
    }
    return supabaseResponse
  }

  // Default — let through
  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
