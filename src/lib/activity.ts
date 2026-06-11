import { createAdminClient } from './supabase/server'

export interface LogActivityParams {
  verb: string
  headline: string
  actorDriverId?: string | null
  actorUserId?: string | null
  trackId?: string | null
  eventId?: string | null
  payload?: Record<string, unknown>
  isPublic?: boolean
  occurredAt?: string
}

export async function logActivity(params: LogActivityParams): Promise<void> {
  try {
    const admin = createAdminClient()
    await admin.from('activity_events').insert({
      verb: params.verb,
      headline: params.headline,
      actor_driver_id: params.actorDriverId ?? null,
      actor_user_id: params.actorUserId ?? null,
      track_id: params.trackId ?? null,
      event_id: params.eventId ?? null,
      payload: params.payload ?? {},
      is_public: params.isPublic ?? true,
      occurred_at: params.occurredAt ?? new Date().toISOString(),
    } as object)
  } catch {
    // Never let activity logging crash a primary action
  }
}
