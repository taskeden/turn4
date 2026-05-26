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
