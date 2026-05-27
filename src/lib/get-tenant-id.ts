'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function getActiveTenantId(): Promise<string> {
  const cookieStore = await cookies()

  // Admins impersonating a track get the impersonated tenant
  const impersonating = cookieStore.get('impersonating_tenant_id')?.value
  if (impersonating) {
    try {
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const admin = createAdminClient()
        const { data: profile } = await admin
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single()
        if (profile?.role === 'admin' || profile?.role === 'super_admin') return impersonating
      }
    } catch { /* fall through */ }
  }

  const fromCookie = cookieStore.get('active_tenant_id')?.value
  if (fromCookie) return fromCookie

  // No cookie — redirect to onboarding so the user can set up their track
  redirect('/onboarding')
}
