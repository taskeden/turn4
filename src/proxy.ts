import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

function makeRedirect(url: URL, supabaseResponse: NextResponse): NextResponse {
  const res = NextResponse.redirect(url)
  supabaseResponse.cookies.getAll().forEach(cookie => {
    res.cookies.set(cookie.name, cookie.value)
  })
  return res
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // ── Env var check ────────────────────────────────────────────────────────────
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !supabaseKey) {
    console.error('[proxy] MISSING ENV VARS — NEXT_PUBLIC_SUPABASE_URL:', !!supabaseUrl, 'NEXT_PUBLIC_SUPABASE_ANON_KEY:', !!supabaseKey)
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
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Log which Supabase auth cookies are present in this request
  const allCookieNames = request.cookies.getAll().map(c => c.name)
  const sbCookieNames = allCookieNames.filter(n => n.startsWith('sb-') || n.includes('supabase'))
  console.log('[proxy]', pathname, '| sb cookies:', sbCookieNames.length ? sbCookieNames : 'NONE')

  const { data: { user }, error: getUserError } = await supabase.auth.getUser()
  console.log('[proxy] getUser →', user?.id ?? null, '| error:', getUserError?.message ?? null)

  const isAuthPage = pathname === '/login' || pathname === '/signup'

  if (user && isAuthPage) {
    return makeRedirect(new URL('/dashboard', request.url), supabaseResponse)
  }

  const isDashboardRoute =
    pathname === '/dashboard' ||
    pathname.startsWith('/events') ||
    pathname.startsWith('/drivers') ||
    pathname.startsWith('/classes') ||
    pathname.startsWith('/points') ||
    pathname.startsWith('/financials') ||
    pathname.startsWith('/settings') ||
    pathname.startsWith('/race-night') ||
    pathname.startsWith('/profile')

  if (!user && isDashboardRoute) {
    return makeRedirect(new URL('/login', request.url), supabaseResponse)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
