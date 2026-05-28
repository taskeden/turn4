import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const { email, password } = await request.json() as { email: string; password: string }

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 })
  }

  const response = NextResponse.json({ ok: true }) // placeholder, replaced below

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, {
              ...options,
              httpOnly: true,
              secure: process.env.NODE_ENV === 'production',
              sameSite: 'lax',
              path: '/',
            })
            console.log('[api/auth/signin] set cookie:', name)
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
  console.log('[api/auth/signin] sign-in success for:', email, 'userId:', userId)

  // Use admin client to bypass RLS for profile lookup
  const admin = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )

  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .single()

  if (profileError || !profile) {
    console.log('[api/auth/signin] profile lookup failed:', profileError?.message)
    // Still signed in — send to homepage, user can navigate from there
    return NextResponse.json({ success: true, redirectTo: '/', tenantId: null })
  }

  const role = profile.role as string
  console.log('[api/auth/signin] role:', role)

  if (role === 'super_admin') {
    return NextResponse.json({ success: true, redirectTo: '/admin', tenantId: null })
  }

  if (role === 'track_admin' || role === 'staff') {
    const { data: membership } = await admin
      .from('tenant_memberships')
      .select('tenant_id')
      .eq('profile_id', userId)
      .eq('status', 'active')
      .maybeSingle()

    const tenantId = membership?.tenant_id ?? null
    console.log('[api/auth/signin] tenantId:', tenantId)
    return NextResponse.json({ success: true, redirectTo: '/dashboard', tenantId })
  }

  if (role === 'driver') {
    return NextResponse.json({ success: true, redirectTo: '/my-profile', tenantId: null })
  }

  return NextResponse.json({ success: true, redirectTo: '/', tenantId: null })
}
