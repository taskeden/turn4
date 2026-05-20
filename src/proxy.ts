import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh the session — must happen before any redirect checks
  const { data: { user } } = await supabase.auth.getUser()

  const isAuthPage = pathname === '/login' || pathname === '/signup'

  // Authenticated user hitting auth pages → send to dashboard
  if (user && isAuthPage) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  // Unauthenticated user hitting a protected route → send to login
  // Public routes: auth pages, public track pages (/{slug}/*), api routes
  const isPublicRoute =
    isAuthPage ||
    pathname.startsWith('/api/') ||
    // Public track pages are any /{slug}/... where slug isn't a dashboard route
    (pathname !== '/' &&
      !pathname.startsWith('/events') &&
      !pathname.startsWith('/karts') &&
      !pathname.startsWith('/drivers') &&
      !pathname.startsWith('/classes') &&
      !pathname.startsWith('/points') &&
      !pathname.startsWith('/financials') &&
      !pathname.startsWith('/settings') &&
      !pathname.startsWith('/race-night'))

  if (!user && !isPublicRoute) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
