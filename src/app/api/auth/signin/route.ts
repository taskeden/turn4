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

  let role = (profile?.role as string) ?? null
  console.log('[api/auth/signin] role from profiles:', role)

  let redirectTo = '/'
  let tenantId: string | null = null

  // Always look up membership for track roles so we have the tenantId
  const { data: membership } = await admin
    .from('tenant_memberships')
    .select('tenant_id, role')
    .eq('profile_id', userId)
    .eq('status', 'active')
    .maybeSingle()

  // Recovery: if no profile row exists but they have a membership, infer their role
  if (!role && membership?.tenant_id) {
    console.log('[api/auth/signin] no profile found — inferring track_admin from membership')
    role = (membership.role as string) || 'track_admin'
    // Repair the missing/empty profile so future logins work
    await admin.from('profiles').upsert({
      id: userId,
      role,
      email: authData.user.email ?? '',
      first_name: authData.user.user_metadata?.first_name ?? '',
      last_name: authData.user.user_metadata?.last_name ?? '',
    } as object, { onConflict: 'id' })
  }

  console.log('[api/auth/signin] resolved role:', role)

  if (role === 'super_admin' || role === 'admin') {
    redirectTo = '/admin'
  } else if (role === 'track_admin' || role === 'staff') {
    redirectTo = '/dashboard'
    tenantId = membership?.tenant_id ?? null
    console.log('[api/auth/signin] tenantId:', tenantId)
  } else if (role === 'driver') {
    redirectTo = '/my-profile'
  } else if (membership?.tenant_id) {
    // Fallback: has a membership but unknown role — send to dashboard
    redirectTo = '/dashboard'
    tenantId = membership.tenant_id ?? null
  }

  return withCookies(
    NextResponse.json({ success: true, redirectTo, tenantId }),
    pendingCookies
  )
}
