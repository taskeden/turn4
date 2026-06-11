'use server'

import { createAdminClient, createClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { revalidatePath } from 'next/cache'

export interface TrackAnnouncement {
  id: string
  title: string
  message: string
  created_at: string
}

export async function sendTrackAnnouncement(
  title: string,
  message: string,
): Promise<{ error?: string; notified?: number }> {
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const admin = createAdminClient()
  const tenantId = await getActiveTenantId()

  const { data: ann, error: annError } = await admin
    .from('announcements')
    .insert({
      title,
      message,
      audience: 'track_followers',
      tenant_id: tenantId,
      sent_by: user.id,
    } as object)
    .select('id')
    .single()

  if (annError) return { error: annError.message }

  const { data: followers } = await admin
    .from('follows')
    .select('follower_user_id')
    .eq('followable_type', 'track')
    .eq('followable_id', tenantId)

  const followerIds = (followers ?? []).map(f => f.follower_user_id as string)

  if (followerIds.length > 0) {
    const notifications = followerIds.map(recipientId => ({
      recipient_id: recipientId,
      kind: 'track_announcement',
      actor_id: null as null,
      subject_type: 'announcement',
      subject_id: ann!.id as string,
      subject_url: null as null,
      body: title,
    }))
    await admin.from('notifications').insert(notifications as object[])
  }

  revalidatePath('/dashboard/announcements')
  return { notified: followerIds.length }
}

export async function getTrackAnnouncements(): Promise<TrackAnnouncement[]> {
  const admin = createAdminClient()
  const tenantId = await getActiveTenantId()

  const { data } = await admin
    .from('announcements')
    .select('id, title, message, created_at')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false })
    .limit(20)

  return (data ?? []).map(a => ({
    id: a.id as string,
    title: a.title as string,
    message: a.message as string,
    created_at: a.created_at as string,
  }))
}
