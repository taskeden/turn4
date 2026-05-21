import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Supabase requires that any response we return from middleware carries the
// same Set-Cookie headers that its internal `setAll` wrote to `supabaseResponse`.
// Returning a plain NextResponse.redirect() would silently drop those cookies,
// causing the session to disappear on the very next request.
function makeRedirect(url: URL, supabaseResponse: NextResponse): NextResponse {
  const res = NextResponse.redirect(url)
  supabaseResponse.cookies.getAll().forEach(cookie => {
    res.cookies.set(cookie.name, cookie.value)
  })
  return res
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // This must be reassigned inside setAll — do not destructure early.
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
          // Write to the request so downstream server components see updated values.
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          // Rebuild supabaseResponse with the refreshed request, then stamp cookies.
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // IMPORTANT: getUser() must be called here (not getSession()) — it validates
  // the JWT against Supabase and triggers a silent token refresh when needed,
  // writing the new tokens into supabaseResponse via setAll above.
  // Do not put any logic between createServerClient and getUser().
  const { data: { user } } = await supabase.auth.getUser()

  const isAuthPage = pathname === '/login' || pathname === '/signup'

  // Authenticated user hitting an auth page → send to dashboard
  if (user && isAuthPage) {
    return makeRedirect(new URL('/', request.url), supabaseResponse)
  }

  // Everything that isn't a dashboard route is public.
  // '/' IS a dashboard route (the main dashboard page).
  const isDashboardRoute =
    pathname === '/' ||
    pathname.startsWith('/events') ||
    pathname.startsWith('/drivers') ||
    pathname.startsWith('/classes') ||
    pathname.startsWith('/points') ||
    pathname.startsWith('/financials') ||
    pathname.startsWith('/settings') ||
    pathname.startsWith('/race-night')

  // Unauthenticated user hitting a protected route → login
  if (!user && isDashboardRoute) {
    return makeRedirect(new URL('/login', request.url), supabaseResponse)
  }

  // Must return supabaseResponse (not a new NextResponse) so the refreshed
  // session cookies are forwarded to the browser.
  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
