'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient, createAdminClient } from '@/lib/supabase/server'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') throw new Error('Not authorized')
}

export async function startImpersonation(tenantId: string) {
  await requireAdmin()

  const cookieStore = await cookies()
  cookieStore.set('impersonating_tenant_id', tenantId, {
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    // Session cookie — clears when browser closes
  })
  redirect('/dashboard')
}

export async function stopImpersonation() {
  const cookieStore = await cookies()
  cookieStore.delete('impersonating_tenant_id')
  redirect('/admin/tracks')
}
