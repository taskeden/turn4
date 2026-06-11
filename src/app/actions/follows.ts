'use server'

import { createAdminClient, createClient } from '@/lib/supabase/server'

export async function followTarget(
  type: 'driver' | 'track',
  targetId: string,
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'not_authenticated' }

  const admin = createAdminClient()
  const { error } = await admin.from('follows').insert({
    follower_user_id: user.id,
    followable_type: type,
    followable_id: targetId,
  } as object)

  // Ignore unique constraint violations (already following)
  if (error && !error.message.includes('unique') && !error.message.includes('duplicate')) {
    return { error: error.message }
  }
  return {}
}

export async function unfollowTarget(
  type: 'driver' | 'track',
  targetId: string,
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'not_authenticated' }

  const admin = createAdminClient()
  const { error } = await admin
    .from('follows')
    .delete()
    .eq('follower_user_id', user.id)
    .eq('followable_type', type)
    .eq('followable_id', targetId)

  if (error) return { error: error.message }
  return {}
}

export async function getFollowerCount(
  type: 'driver' | 'track',
  targetId: string,
): Promise<number> {
  const admin = createAdminClient()
  const { count } = await admin
    .from('follows')
    .select('*', { count: 'exact', head: true })
    .eq('followable_type', type)
    .eq('followable_id', targetId)
  return count ?? 0
}
