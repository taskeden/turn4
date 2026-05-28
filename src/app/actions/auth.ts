'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'

export type AuthState = {
  error?: string
} | undefined

export async function signIn(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  if (!email || !password) {
    return { error: 'Email and password are required.' }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })

  if (error || !data.user) {
    return { error: error?.message ?? 'Sign in failed.' }
  }

  const userId = data.user.id
  const admin = createAdminClient()

  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .single()

  let role = (profile?.role as string) ?? null

  const { data: membership } = await admin
    .from('tenant_memberships')
    .select('tenant_id, role')
    .eq('profile_id', userId)
    .eq('status', 'active')
    .maybeSingle()

  // Recovery: no profile row but has membership → infer role, repair profile
  if (!role && membership?.tenant_id) {
    role = (membership.role as string) || 'track_admin'
    await admin.from('profiles').upsert({
      id: userId,
      role,
      email: data.user.email ?? '',
      first_name: data.user.user_metadata?.first_name ?? '',
      last_name: data.user.user_metadata?.last_name ?? '',
    } as object, { onConflict: 'id' })
  }

  // DEBUG — remove after diagnosing nolan@propix3d.com
  return {
    error: `DEBUG: userId=${userId} | role=${JSON.stringify(role)} | profileExists=${!!profile} | membershipTenantId=${membership?.tenant_id ?? 'none'} | membershipRole=${(membership as { role?: string } | null)?.role ?? 'none'}`,
  }

  // Set active_tenant_id so dashboard layout knows which track to load
  if ((role === 'track_admin' || role === 'staff') && membership?.tenant_id) {
    const cookieStore = await cookies()
    cookieStore.set('active_tenant_id', membership!.tenant_id, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      httpOnly: false,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })
  }

  if (role === 'super_admin' || role === 'admin') redirect('/admin')
  if (role === 'track_admin' || role === 'staff') redirect('/dashboard')
  if (role === 'driver') redirect('/my-profile')
  if (membership?.tenant_id) redirect('/dashboard')

  redirect('/')
}

export async function signOut(): Promise<never> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
