import { createServerClient } from '@supabase/ssr'
import { createAdminClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// Route Handler for password login — gives us direct control over Set-Cookie
// headers on the response, bypassing the Next.js server-action redirect pattern
// which was not flushing cookies to the browser in production.
//
// This handler is the single source of truth for the main (driver / track_admin)
// sign-in flow. It authenticates, persists the session cookies, resolves the
// user's role + tenant entirely server-side (via the service-role admin client,
// which bypasses RLS), and returns the destination path so the client only has
// to perform a single navigation. This removes the fragile client-side
// `profiles` / `tenant_memberships` reads that previously ran on the browser.

function friendlyAuthError(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('email not confirmed')) {
    return 'Please confirm your email before signing in. Check your inbox for a confirmation link.'
  }
  if (m.includes('invalid login credentials') || m.includes('invalid credentials')) {
    return 'Incorrect email or password. Please try again.'
  }
  return message || 'Sign in failed. Please try again.'
}

export async function POST(request: NextRequest) {
  let body: { email?: string; password?: string }
  try {
    body = (await request.json()) as { email?: string; password?: string }
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const email = body.email?.trim() ?? ''
  const password = body.password?.trim() ?? ''

  if (!email || !password) {
    return NextResponse.json({ error: 'Please enter your email and password.' }, { status: 400 })
  }

  // Build the success response first so we can stamp cookies onto it inside setAll.
  const response = NextResponse.json({ ok: true, redirectTo: '/' })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          // Write directly onto the response object — this is a standard HTTP
          // response so Set-Cookie headers are guaranteed to reach the browser.
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, {
              ...options,
              httpOnly: true,
              secure: true,
              sameSite: 'lax',
              path: '/',
            })
          })
        },
      },
    }
  )

  const { data: authData, error } = await supabase.auth.signInWithPassword({ email, password })

  if (error || !authData.user) {
    return NextResponse.json(
      { error: error ? friendlyAuthError(error.message) : 'Sign in failed. Please try again.' },
      { status: 401 }
    )
  }

  // Resolve role + tenant server-side with the service-role client (bypasses RLS),
  // so routing never depends on client-side reads succeeding over a flaky network.
  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', authData.user.id)
    .single()

  const role = (profile?.role as string | undefined) ?? undefined

  let redirectTo = '/'

  if (role === 'super_admin' || role === 'admin') {
    redirectTo = '/admin'
  } else if (role === 'driver') {
    redirectTo = '/my-profile'
  } else if (role === 'track_admin' || role === 'staff') {
    redirectTo = '/dashboard'
  }

  // For track-side roles (or no role at all), resolve the active tenant and stamp
  // the active_tenant_id cookie so the dashboard loads the right track immediately.
  if (role !== 'super_admin' && role !== 'admin' && role !== 'driver') {
    const { data: membership } = await admin
      .from('tenant_memberships')
      .select('tenant_id')
      .eq('profile_id', authData.user.id)
      .maybeSingle()

    if (membership?.tenant_id) {
      response.cookies.set('active_tenant_id', membership.tenant_id as string, {
        path: '/',
        maxAge: 31536000,
        sameSite: 'lax',
        secure: true,
      })
      // No explicit role but a membership exists → treat as track-side user.
      if (!role) redirectTo = '/dashboard'
    }
  }

  // Re-stamp the resolved redirect onto the response body.
  return NextResponse.json({ ok: true, redirectTo }, { headers: response.headers })
}
