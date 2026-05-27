'use server'

import { createAdminClient, createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

// Change a user's role
export async function changeUserRole(userId: string, newRole: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('profiles')
    .update({ role: newRole })
    .eq('id', userId)
  if (error) return { error: error.message }
  revalidatePath('/admin/users')
  return {}
}

// Send a password reset email
export async function resetUserPassword(email: string): Promise<{ error?: string; link?: string }> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.auth.admin.generateLink({
    type: 'recovery',
    email,
  })
  if (error) return { error: error.message }
  return { link: data.properties?.action_link }
}

// Delete a user (removes from auth.users, cascades to profiles)
export async function deleteUser(userId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const { error } = await supabase.auth.admin.deleteUser(userId)
  if (error) return { error: error.message }
  revalidatePath('/admin/users')
  return {}
}

// Promote a user to super_admin by email
export async function promoteToSuperAdmin(email: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', email)
    .single()
  if (profileError || !profile) return { error: 'User not found with that email' }
  const { error } = await supabase
    .from('profiles')
    .update({ role: 'super_admin' })
    .eq('id', profile.id)
  if (error) return { error: error.message }
  revalidatePath('/admin/settings')
  return {}
}

// Deactivate tracks with no events in 12+ months
export async function purgeInactiveTenants(): Promise<{ purged?: number; error?: string }> {
  const supabase = createAdminClient()
  const client = await createClient()
  const { data: { user } } = await client.auth.getUser()
  if (!user) return { error: 'Unauthorized' }
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'super_admin') return { error: 'Forbidden' }

  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - 12)
  const cutoffDate = cutoff.toISOString().slice(0, 10)

  // Find tenants where the most recent event is older than 12 months or they have no events
  const { data: activeTenants } = await supabase
    .from('tenants')
    .select('id')
    .eq('is_active', true)

  if (!activeTenants?.length) return { purged: 0 }

  const tenantIds = activeTenants.map(t => t.id as string)

  // Get the most recent event per tenant
  const { data: recentEvents } = await supabase
    .from('events')
    .select('tenant_id, event_date')
    .in('tenant_id', tenantIds)
    .order('event_date', { ascending: false })

  const lastEventByTenant: Record<string, string> = {}
  for (const ev of recentEvents ?? []) {
    const tid = ev.tenant_id as string
    if (!lastEventByTenant[tid]) lastEventByTenant[tid] = ev.event_date as string
  }

  const toDeactivate = tenantIds.filter(id => {
    const last = lastEventByTenant[id]
    return !last || last < cutoffDate
  })

  if (toDeactivate.length === 0) return { purged: 0 }

  const { error } = await supabase
    .from('tenants')
    .update({ is_active: false })
    .in('id', toDeactivate)

  if (error) return { error: error.message }
  revalidatePath('/admin/settings')
  revalidatePath('/admin')
  return { purged: toDeactivate.length }
}

// Save announcement
export async function saveAnnouncement(
  title: string,
  message: string,
  audience: string,
  sentBy: string,
): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('announcements')
    .insert({ title, message, audience, sent_by: sentBy })
  if (error) return { error: error.message }
  revalidatePath('/admin/announcements')
  return {}
}
