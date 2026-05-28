'use server'

import { createAdminClient, createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

const PROTECTED_EMAIL = 'n.mckim11@gmail.com'

// ── Change a user's role ──────────────────────────────────────────────────────
export async function changeUserRole(userId: string, newRole: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const client = await createClient()
  const { data: { user: currentUser } } = await client.auth.getUser()

  if (userId === currentUser?.id) return { error: 'You cannot change your own role.' }

  const { data: target } = await supabase.from('profiles').select('email').eq('id', userId).single()
  if (target?.email === PROTECTED_EMAIL) return { error: 'This account is protected and cannot be modified.' }

  const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', userId)
  if (error) return { error: error.message }
  revalidatePath('/admin/users')
  return {}
}

// ── Send a password reset link ────────────────────────────────────────────────
export async function resetUserPassword(email: string): Promise<{ error?: string; link?: string }> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.auth.admin.generateLink({ type: 'recovery', email })
  if (error) return { error: error.message }
  return { link: data.properties?.action_link }
}

// ── Delete a user (cascade cleanup, then auth delete) ────────────────────────
export async function deleteUser(userId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const client = await createClient()
  const { data: { user: currentUser } } = await client.auth.getUser()

  if (userId === currentUser?.id) return { error: 'You cannot delete your own account.' }

  const { data: target } = await supabase.from('profiles').select('email').eq('id', userId).single()
  if (target?.email === PROTECTED_EMAIL) return { error: 'This account is protected and cannot be deleted.' }

  await supabase.from('tenant_memberships').delete().eq('profile_id', userId)
  await supabase.from('profiles').update({ driver_id: null, is_driver: false } as object).eq('id', userId)
  await supabase.from('profiles').delete().eq('id', userId)

  const { error } = await supabase.auth.admin.deleteUser(userId)
  if (error) return { error: error.message }

  revalidatePath('/admin/users')
  revalidatePath('/admin')
  return {}
}

// ── Delete a track (cascade in FK order) ─────────────────────────────────────
export async function deleteTrack(tenantId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()

  // Get series IDs for this tenant before deleting (needed for points_programs)
  const { data: seriesRows } = await supabase.from('series').select('id').eq('tenant_id', tenantId)
  const seriesIds = (seriesRows ?? []).map(s => s.id as string)

  // Delete standings before programs
  await supabase.from('points_standings').delete().eq('tenant_id', tenantId)

  // Delete programs via series IDs
  if (seriesIds.length > 0) {
    await supabase.from('points_programs').delete().in('series_id', seriesIds)
  }

  // Rest of cascade in FK order
  await supabase.from('event_financials').delete().eq('tenant_id', tenantId)
  await supabase.from('results').delete().eq('tenant_id', tenantId)
  await supabase.from('lineups').delete().eq('tenant_id', tenantId)
  await supabase.from('races').delete().eq('tenant_id', tenantId)
  await supabase.from('entries').delete().eq('tenant_id', tenantId)
  await supabase.from('event_classes').delete().eq('tenant_id', tenantId)
  await supabase.from('events').delete().eq('tenant_id', tenantId)
  await supabase.from('series').delete().eq('tenant_id', tenantId)
  await supabase.from('classes').delete().eq('tenant_id', tenantId)
  await supabase.from('driver_track_history').delete().eq('tenant_id', tenantId)
  await supabase.from('sponsors').delete().eq('tenant_id', tenantId)
  await supabase.from('tenant_memberships').delete().eq('tenant_id', tenantId)

  const { error } = await supabase.from('tenants').delete().eq('id', tenantId)
  if (error) return { error: error.message }

  revalidatePath('/admin/tracks')
  revalidatePath('/admin')
  return {}
}

// ── Suspend / reactivate a track ──────────────────────────────────────────────
export async function toggleTrackSuspend(tenantId: string, isActive: boolean): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const { error } = await supabase.from('tenants').update({ is_active: isActive } as object).eq('id', tenantId)
  if (error) return { error: error.message }
  revalidatePath('/admin/tracks')
  revalidatePath('/admin')
  return {}
}

// ── Promote a user to super_admin ─────────────────────────────────────────────
export async function promoteToSuperAdmin(email: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const { data: profile, error: profileError } = await supabase
    .from('profiles').select('id').eq('email', email).single()
  if (profileError || !profile) return { error: 'User not found with that email' }
  const { error } = await supabase.from('profiles').update({ role: 'super_admin' }).eq('id', profile.id)
  if (error) return { error: error.message }
  revalidatePath('/admin/settings')
  return {}
}

// ── Deactivate tracks with no events in 12+ months ───────────────────────────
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

  const { data: activeTenants } = await supabase.from('tenants').select('id').eq('is_active', true)
  if (!activeTenants?.length) return { purged: 0 }

  const tenantIds = activeTenants.map(t => t.id as string)
  const { data: recentEvents } = await supabase
    .from('events').select('tenant_id, event_date')
    .in('tenant_id', tenantIds).order('event_date', { ascending: false })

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

  const { error } = await supabase.from('tenants').update({ is_active: false }).in('id', toDeactivate)
  if (error) return { error: error.message }
  revalidatePath('/admin/settings')
  revalidatePath('/admin')
  return { purged: toDeactivate.length }
}

// ── Save announcement ─────────────────────────────────────────────────────────
export async function saveAnnouncement(
  title: string, message: string, audience: string, sentBy: string,
): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const { error } = await supabase.from('announcements').insert({ title, message, audience, sent_by: sentBy })
  if (error) return { error: error.message }
  revalidatePath('/admin/announcements')
  return {}
}
