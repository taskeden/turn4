'use server'

import { cookies } from 'next/headers'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'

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
        if (profile?.role === 'admin') return impersonating
      }
    } catch { /* fall through */ }
  }

  const fromCookie = cookieStore.get('active_tenant_id')?.value
  if (fromCookie) return fromCookie

  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return THE_HANDLE_TENANT_ID

    const admin = createAdminClient()
    const { data: profile } = await admin
      .from('profiles')
      .select('tenant_id')
      .eq('id', user.id)
      .single()

    return (profile?.tenant_id as string | null) ?? THE_HANDLE_TENANT_ID
  } catch {
    return THE_HANDLE_TENANT_ID
  }
}
