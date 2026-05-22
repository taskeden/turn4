'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

export async function setActiveTenant(tenantId: string) {
  const cookieStore = await cookies()
  cookieStore.set('active_tenant_id', tenantId, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
  redirect('/dashboard')
}

export async function setActiveTenantOnly(tenantId: string) {
  const cookieStore = await cookies()
  cookieStore.set('active_tenant_id', tenantId, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
}
