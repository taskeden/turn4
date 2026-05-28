import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Always let static files and auth callbacks through
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/api/auth/')
  ) {
    return NextResponse.next()
  }

  const supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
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
    },
  )

  const { data: { user } } = await supabase.auth.getUser()

  // Routes that require authentication
  const isProtected =
    (pathname.startsWith('/admin') && pathname !== '/admin/login' && pathname !== '/admin/logout') ||
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/events') ||
    pathname.startsWith('/race-night') ||
    pathname.startsWith('/points') ||
    pathname.startsWith('/financials') ||
    pathname.startsWith('/settings') ||
    pathname.startsWith('/classes') ||
    pathname.startsWith('/karts') ||
    pathname.startsWith('/profile') ||
    pathname.startsWith('/my-profile') ||
    pathname.startsWith('/drivers/join') ||
    pathname.startsWith('/import') ||
    pathname.startsWith('/classes')

  // Unauthenticated on protected route → login
  if (!user && isProtected) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', pathname)
    const redirect = NextResponse.redirect(url)
    supabaseResponse.cookies.getAll().forEach(c => redirect.cookies.set(c.name, c.value))
    return redirect
  }

  // Logged-in user on login/signup → route by active tenant cookie, else home
  if (user && (pathname === '/login' || pathname === '/signup')) {
    const url = request.nextUrl.clone()
    const activeTenantId = request.cookies.get('active_tenant_id')?.value
    url.pathname = activeTenantId ? '/dashboard' : '/'
    const redirect = NextResponse.redirect(url)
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
