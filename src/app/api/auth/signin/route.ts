import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import type { CookieOptions } from '@supabase/ssr'

type PendingCookie = { name: string; value: string; options: CookieOptions }

function withCookies(response: NextResponse, cookies: PendingCookie[]): NextResponse {
  cookies.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, {
      ...options,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    })
  })
  return response
}

export async function POST(request: NextRequest) {
  const { email, password } = await request.json() as { email: string; password: string }

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 })
  }

  // Collect cookies as Supabase sets them — applied to the final response later
  const pendingCookies: PendingCookie[] = []

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(c => {
            pendingCookies.push(c)
            console.log('[api/auth/signin] queued cookie:', c.name)
          })
        },
      },
    }
  )

  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password })

  if (authError || !authData.user) {
    console.log('[api/auth/signin] sign-in error:', authError?.message)
    return NextResponse.json({ error: authError?.message ?? 'Sign in failed.' }, { status: 401 })
  }

  const userId = authData.user.id
  console.log('[api/auth/signin] sign-in success for:', email, 'cookies queued:', pendingCookies.length)

  const admin = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )

  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .single()

  const role = (profile?.role as string) ?? null
  console.log('[api/auth/signin] role:', role)

  let redirectTo = '/'
  let tenantId: string | null = null

  if (role === 'super_admin') {
    redirectTo = '/admin'
  } else if (role === 'track_admin' || role === 'staff') {
    redirectTo = '/dashboard'
    const { data: membership } = await admin
      .from('tenant_memberships')
      .select('tenant_id')
      .eq('profile_id', userId)
      .eq('status', 'active')
      .maybeSingle()
    tenantId = membership?.tenant_id ?? null
    console.log('[api/auth/signin] tenantId:', tenantId)
  } else if (role === 'driver') {
    redirectTo = '/my-profile'
  }

  return withCookies(
    NextResponse.json({ success: true, redirectTo, tenantId }),
    pendingCookies
  )
}
