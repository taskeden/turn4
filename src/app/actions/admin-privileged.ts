'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { requireSuperAdmin, auditLog } from '@/lib/admin-audit'
import { revalidatePath } from 'next/cache'
import { recalculateStandingsForTenant } from './points'

// ── Merge two driver records ───────────────────────────────────────────────────
export async function mergeDrivers(
  primaryId: string,
  duplicateId: string,
): Promise<{ error?: string }> {
  let actorId: string
  try {
    actorId = await requireSuperAdmin()
  } catch (e) {
    return { error: (e as Error).message }
  }

  const admin = createAdminClient()

  const [{ data: primaryBefore }, { data: duplicateBefore }] = await Promise.all([
    admin.from('drivers').select('*').eq('id', primaryId).single(),
    admin.from('drivers').select('*').eq('id', duplicateId).single(),
  ])

  if (!primaryBefore || !duplicateBefore) return { error: 'One or both drivers not found' }

  // 1. Move results
  await admin.from('results').update({ driver_id: primaryId } as object).eq('driver_id', duplicateId)

  // 2. Move entries / registrations
  await admin.from('entries').update({ driver_id: primaryId } as object).eq('driver_id', duplicateId)

  // 3. Move activity_events
  await admin.from('activity_events').update({ actor_driver_id: primaryId } as object).eq('actor_driver_id', duplicateId)

  // 4. Move profile_claims (only if primary doesn't already have pending)
  const { data: existingClaim } = await admin
    .from('profile_claims')
    .select('id')
    .eq('driver_id', primaryId)
    .eq('status', 'pending')
    .maybeSingle()

  if (!existingClaim) {
    await admin.from('profile_claims').update({ driver_id: primaryId } as object).eq('driver_id', duplicateId)
  }

  // 5. Remove follows for duplicate (can't merge easily)
  await admin.from('follows')
    .delete()
    .eq('followable_type', 'driver')
    .eq('followable_id', duplicateId)

  // 6. Merge driver_track_history
  const { data: dupHistory } = await admin
    .from('driver_track_history')
    .select('tenant_id, starts, wins')
    .eq('driver_id', duplicateId)

  for (const dth of dupHistory ?? []) {
    const tenantId = dth.tenant_id as string
    const { data: primaryDth } = await admin
      .from('driver_track_history')
      .select('driver_id, tenant_id, starts, wins')
      .eq('driver_id', primaryId)
      .eq('tenant_id', tenantId)
      .maybeSingle()

    if (primaryDth) {
      await admin.from('driver_track_history').update({
        starts: (primaryDth.starts ?? 0) + (dth.starts ?? 0),
        wins: (primaryDth.wins ?? 0) + (dth.wins ?? 0),
      } as object).eq('driver_id', primaryId).eq('tenant_id', tenantId)
      await admin.from('driver_track_history').delete()
        .eq('driver_id', duplicateId).eq('tenant_id', tenantId)
    } else {
      await admin.from('driver_track_history').update({ driver_id: primaryId } as object)
        .eq('driver_id', duplicateId).eq('tenant_id', tenantId)
    }
  }

  // 7. Move karts
  await admin.from('cars').update({ driver_id: primaryId } as object).eq('driver_id', duplicateId)

  // 8. Soft-delete duplicate
  await admin.from('drivers').update({ is_active: false, profile_id: null } as object).eq('id', duplicateId)

  await auditLog(actorId, {
    action: 'driver.merge',
    targetType: 'driver',
    targetId: primaryId,
    before: { primary: primaryBefore, duplicate: duplicateBefore },
    note: `Merged ${duplicateId} → ${primaryId}`,
  })

  revalidatePath('/admin/drivers')
  return {}
}

// ── Update a single driver field ───────────────────────────────────────────────
const ALLOWED_DRIVER_FIELDS = new Set(['first_name', 'last_name', 'city', 'state', 'bio', 'is_claimed', 'claim_email'])

export async function updateDriverField(
  driverId: string,
  field: string,
  value: string,
): Promise<{ error?: string }> {
  let actorId: string
  try {
    actorId = await requireSuperAdmin()
  } catch (e) {
    return { error: (e as Error).message }
  }

  if (!ALLOWED_DRIVER_FIELDS.has(field)) return { error: 'Field not allowed' }

  const admin = createAdminClient()
  const { data: before } = await admin.from('drivers').select('*').eq('id', driverId).single()

  const updateValue: unknown = field === 'is_claimed' ? value === 'true' : value
  const { error } = await admin.from('drivers').update({ [field]: updateValue } as object).eq('id', driverId)
  if (error) return { error: error.message }

  await auditLog(actorId, {
    action: 'driver.edit',
    targetType: 'driver',
    targetId: driverId,
    before: before ?? undefined,
    after: { [field]: updateValue },
  })

  revalidatePath('/admin/drivers')
  return {}
}

// ── Update track fields ────────────────────────────────────────────────────────
const ALLOWED_TRACK_FIELDS = new Set([
  'name', 'slug', 'city', 'state', 'description', 'primary_color',
  'website', 'email', 'plan', 'is_active',
])

export async function updateTrackField(
  tenantId: string,
  fields: Record<string, unknown>,
): Promise<{ error?: string }> {
  let actorId: string
  try {
    actorId = await requireSuperAdmin()
  } catch (e) {
    return { error: (e as Error).message }
  }

  const sanitized: Record<string, unknown> = {}
  for (const [key, val] of Object.entries(fields)) {
    if (ALLOWED_TRACK_FIELDS.has(key)) sanitized[key] = val
  }
  if (Object.keys(sanitized).length === 0) return { error: 'No valid fields provided' }

  const admin = createAdminClient()
  const { data: before } = await admin.from('tenants').select('*').eq('id', tenantId).single()

  const { error } = await admin.from('tenants').update(sanitized as object).eq('id', tenantId)
  if (error) return { error: error.message }

  await auditLog(actorId, {
    action: 'track.edit',
    targetType: 'track',
    targetId: tenantId,
    before: before ?? undefined,
    after: sanitized,
  })

  revalidatePath('/admin/tracks')
  revalidatePath(`/admin/tracks/${tenantId}`)
  return {}
}

// ── Add a member to a track ────────────────────────────────────────────────────
export async function addTrackMember(
  tenantId: string,
  profileId: string,
  role: 'track_admin' | 'staff',
): Promise<{ error?: string }> {
  let actorId: string
  try {
    actorId = await requireSuperAdmin()
  } catch (e) {
    return { error: (e as Error).message }
  }

  const admin = createAdminClient()
  const { error } = await admin.from('tenant_memberships').upsert({
    tenant_id: tenantId,
    profile_id: profileId,
    role,
    status: 'active',
  } as object, { onConflict: 'tenant_id,profile_id' })

  if (error) return { error: error.message }

  await auditLog(actorId, {
    action: 'track.member.add',
    targetType: 'track',
    targetId: tenantId,
    note: `Added profile ${profileId} as ${role}`,
  })

  revalidatePath(`/admin/tracks/${tenantId}`)
  return {}
}

// ── Look up profile ID by email (for adding track members) ────────────────────
export async function lookupProfileId(email: string): Promise<{ profileId?: string; error?: string }> {
  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle()
  if (!profile) return { error: 'No user found with that email' }
  return { profileId: profile.id as string }
}

// ── Remove a member from a track ──────────────────────────────────────────────
export async function removeTrackMember(
  tenantId: string,
  profileId: string,
): Promise<{ error?: string }> {
  let actorId: string
  try {
    actorId = await requireSuperAdmin()
  } catch (e) {
    return { error: (e as Error).message }
  }

  const admin = createAdminClient()
  const { error } = await admin.from('tenant_memberships')
    .delete()
    .eq('tenant_id', tenantId)
    .eq('profile_id', profileId)

  if (error) return { error: error.message }

  await auditLog(actorId, {
    action: 'track.member.remove',
    targetType: 'track',
    targetId: tenantId,
    note: `Removed profile ${profileId}`,
  })

  revalidatePath(`/admin/tracks/${tenantId}`)
  return {}
}

// ── Approve a driver profile claim ────────────────────────────────────────────
export async function approveProfileClaim(claimId: string): Promise<{ error?: string }> {
  let actorId: string
  try {
    actorId = await requireSuperAdmin()
  } catch (e) {
    return { error: (e as Error).message }
  }

  const admin = createAdminClient()
  const { data: claim } = await admin
    .from('profile_claims')
    .select('driver_id, requesting_user_id')
    .eq('id', claimId)
    .single()

  if (!claim) return { error: 'Claim not found' }

  const { driver_id, requesting_user_id } = claim as { driver_id: string; requesting_user_id: string }

  await admin.from('profile_claims').update({
    status: 'approved',
    decided_by: actorId,
    decided_at: new Date().toISOString(),
  } as object).eq('id', claimId)

  await admin.from('profiles').update({
    is_driver: true,
    driver_id,
  } as object).eq('id', requesting_user_id)

  await admin.from('drivers').update({
    is_claimed: true,
    profile_id: requesting_user_id,
  } as object).eq('id', driver_id)

  await admin.from('notifications').insert({
    recipient_id: requesting_user_id,
    kind: 'claim_approved',
    body: 'Your driver profile claim was approved',
    subject_type: 'driver',
    subject_id: driver_id,
    subject_url: `/drivers/${driver_id}`,
  } as object)

  await auditLog(actorId, {
    action: 'claim.approve',
    targetType: 'driver',
    targetId: driver_id,
    note: `Claim ${claimId} approved for user ${requesting_user_id}`,
  })

  revalidatePath('/admin/claims')
  return {}
}

// ── Reject a driver profile claim ─────────────────────────────────────────────
export async function rejectProfileClaim(claimId: string): Promise<{ error?: string }> {
  let actorId: string
  try {
    actorId = await requireSuperAdmin()
  } catch (e) {
    return { error: (e as Error).message }
  }

  const admin = createAdminClient()
  const { data: claim } = await admin
    .from('profile_claims')
    .select('driver_id, requesting_user_id')
    .eq('id', claimId)
    .single()

  if (!claim) return { error: 'Claim not found' }

  const { driver_id, requesting_user_id } = claim as { driver_id: string; requesting_user_id: string }

  await admin.from('profile_claims').update({
    status: 'rejected',
    decided_by: actorId,
    decided_at: new Date().toISOString(),
  } as object).eq('id', claimId)

  await admin.from('notifications').insert({
    recipient_id: requesting_user_id,
    kind: 'claim_rejected',
    body: 'Your driver profile claim was not approved',
    subject_type: 'driver',
    subject_id: driver_id,
    subject_url: `/drivers/${driver_id}`,
  } as object)

  await auditLog(actorId, {
    action: 'claim.reject',
    targetType: 'driver',
    targetId: driver_id,
    note: `Claim ${claimId} rejected for user ${requesting_user_id}`,
  })

  revalidatePath('/admin/claims')
  return {}
}

// ── Edit a result ─────────────────────────────────────────────────────────────
export async function editResult(
  resultId: string,
  fields: { finishing_position?: number; points_earned?: number; is_official?: boolean },
): Promise<{ error?: string }> {
  let actorId: string
  try {
    actorId = await requireSuperAdmin()
  } catch (e) {
    return { error: (e as Error).message }
  }

  const admin = createAdminClient()
  const { data: before } = await admin
    .from('results')
    .select('id, finishing_position, points_earned, is_official, tenant_id')
    .eq('id', resultId)
    .single()

  if (!before) return { error: 'Result not found' }

  const { error } = await admin.from('results').update(fields as object).eq('id', resultId)
  if (error) return { error: error.message }

  await auditLog(actorId, {
    action: 'result.edit',
    targetType: 'result',
    targetId: resultId,
    before: before,
    after: fields,
  })

  revalidatePath('/admin/results')
  return {}
}

// ── Recompute standings for a tenant ──────────────────────────────────────────
export async function recomputeStandingsAdmin(
  tenantId: string,
): Promise<{ error?: string; updated?: number }> {
  let actorId: string
  try {
    actorId = await requireSuperAdmin()
  } catch (e) {
    return { error: (e as Error).message }
  }

  const result = await recalculateStandingsForTenant(tenantId)

  await auditLog(actorId, {
    action: 'standings.recompute',
    targetType: 'track',
    targetId: tenantId,
    note: `Recomputed standings: ${result.updated ?? 0} programs updated`,
  })

  return result
}

// ── Soft-delete a comment ──────────────────────────────────────────────────────
export async function deleteComment(commentId: string): Promise<{ error?: string }> {
  let actorId: string
  try {
    actorId = await requireSuperAdmin()
  } catch (e) {
    return { error: (e as Error).message }
  }

  const admin = createAdminClient()
  const { error } = await admin
    .from('comments')
    .update({ deleted_at: new Date().toISOString() } as object)
    .eq('id', commentId)

  if (error) return { error: error.message }

  await auditLog(actorId, {
    action: 'comment.delete',
    targetType: 'comment',
    targetId: commentId,
  })

  revalidatePath('/admin/moderation')
  return {}
}

// ── Send a broadcast ──────────────────────────────────────────────────────────
export async function sendBroadcast(
  title: string,
  message: string,
  audience: 'all' | 'track_followers' | 'all_drivers',
  tenantId?: string,
): Promise<{ error?: string; notified?: number }> {
  let actorId: string
  try {
    actorId = await requireSuperAdmin()
  } catch (e) {
    return { error: (e as Error).message }
  }

  const admin = createAdminClient()

  await admin.from('announcements').insert({
    title,
    message,
    audience,
    sent_by: actorId,
  } as object)

  let recipientIds: string[] = []

  if (audience === 'all') {
    const { data: profiles } = await admin.from('profiles').select('id')
    recipientIds = (profiles ?? []).map((p) => p.id as string)
  } else if (audience === 'track_followers' && tenantId) {
    const { data: follows } = await admin
      .from('follows')
      .select('follower_user_id')
      .eq('followable_type', 'track')
      .eq('followable_id', tenantId)
    recipientIds = (follows ?? []).map((f) => f.follower_user_id as string)
  } else if (audience === 'all_drivers') {
    const { data: profiles } = await admin.from('profiles').select('id').eq('is_driver', true)
    recipientIds = (profiles ?? []).map((p) => p.id as string)
  }

  if (recipientIds.length > 0) {
    const notifications = recipientIds.map((recipientId) => ({
      recipient_id: recipientId,
      kind: 'announcement',
      body: title,
      subject_url: '/feed',
    }))
    await admin.from('notifications').insert(notifications as object[])
  }

  await auditLog(actorId, {
    action: 'broadcast.send',
    note: `Broadcast "${title}" to audience=${audience}, notified=${recipientIds.length}`,
  })

  revalidatePath('/admin/announcements')
  return { notified: recipientIds.length }
}
