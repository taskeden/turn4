'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { THE_HANDLE_TENANT_ID } from '@/lib/constants/tenant'

export interface EventSettings {
  subtitle?: string | null
  round_number?: number | null
  estimated_end_at?: string | null
  registration_header_text?: string | null
  registration_message?: string | null
  registration_confirmation_message?: string | null
  allow_walkup_registration?: boolean
  require_emergency_contact?: boolean
  require_weight?: boolean
  require_transponder?: boolean
  qualifying_method?: string
  num_heats_per_class?: number
  heat_format?: string
  has_bmain?: boolean
  has_dash?: boolean
  provisional_spots?: number
  redraw_top_n?: number
  track_prep_notes?: string | null
  is_series_event?: boolean
  series_name?: string | null
  points_multiplier?: number
  live_stream_url?: string | null
  facebook_event_url?: string | null
  social_share_message?: string | null
  senior_military_price?: number | null
  reminder_enabled?: boolean
  reminder_hours_before?: number
  rain_out_template?: string | null
  custom_notification_message?: string | null
  class_config?: Record<string, {
    heat_laps?: number | null
    bmain_laps?: number | null
    feature_laps?: number | null
    transfer_from_heat?: number | null
    transfer_from_bmain?: number | null
    invert_top_n?: number | null
    purse_breakdown?: { position: number; amount: number }[]
  }>
}

export interface SaveEventSettingsPayload {
  eventId: string
  name: string
  description: string
  event_type: string
  start_date: string
  is_public: boolean
  featured: boolean
  hero_image_url: string
  flyer_url: string
  gates_open_at: string
  hot_laps_at: string
  racing_starts_at: string
  registration_opens_at: string
  registration_closes_at: string
  spectator_price: string
  spectator_price_child: string
  pit_pass_price: string
  total_purse: string
  surface_condition: string
  weather_notes: string
  sanctioning_body: string
  sanction_number: string
  settings: EventSettings
  classFees: Record<string, string>
  classMaxEntries: Record<string, string>
}

function n(val: string): number | null {
  const v = parseFloat(val)
  return isNaN(v) ? null : v
}

function dt(val: string): string | null {
  if (!val) return null
  try {
    const d = new Date(val)
    if (isNaN(d.getTime())) return null
    return d.toISOString()
  } catch {
    return null
  }
}

export async function saveEventSettings(
  payload: SaveEventSettingsPayload,
): Promise<{ success?: boolean; error?: string }> {
  if (!payload.name?.trim()) return { error: 'Event name is required' }
  if (!payload.start_date?.trim()) return { error: 'Start date is required' }

  const supabase = createAdminClient()

  const { data: existing, error: fetchError } = await supabase
    .from('events')
    .select('notes')
    .eq('id', payload.eventId)
    .single()

  if (fetchError || !existing) {
    return { error: `Failed to fetch event: ${fetchError?.message ?? 'not found'}` }
  }

  let existingNotes: Record<string, unknown> = {}
  if (existing.notes) {
    try {
      const parsed = typeof existing.notes === 'string'
        ? JSON.parse(existing.notes)
        : existing.notes
      if (parsed && typeof parsed === 'object') existingNotes = parsed as Record<string, unknown>
    } catch {
    }
  }

  const mergedNotes = {
    ...existingNotes,
    eventSettings: payload.settings,
  }

  const eventUpdate = {
    name: payload.name.trim(),
    description: payload.description || null,
    event_type: payload.event_type,
    start_date: dt(payload.start_date),
    is_public: payload.is_public,
    featured: payload.featured,
    hero_image_url: payload.hero_image_url || null,
    flyer_url: payload.flyer_url || null,
    gates_open_at: dt(payload.gates_open_at),
    hot_laps_at: dt(payload.hot_laps_at),
    racing_starts_at: dt(payload.racing_starts_at),
    registration_opens_at: dt(payload.registration_opens_at),
    registration_closes_at: dt(payload.registration_closes_at),
    spectator_price: n(payload.spectator_price),
    spectator_price_child: n(payload.spectator_price_child),
    pit_pass_price: n(payload.pit_pass_price),
    total_purse: n(payload.total_purse),
    surface_condition: payload.surface_condition || null,
    weather_notes: payload.weather_notes || null,
    sanctioning_body: payload.sanctioning_body || null,
    sanction_number: payload.sanction_number || null,
    notes: mergedNotes,
  }

  const { error: updateError } = await supabase
    .from('events')
    .update(eventUpdate as object)
    .eq('id', payload.eventId)

  if (updateError) {
    return { error: `Failed to update event: ${updateError.message}` }
  }

  for (const [ecId, fee] of Object.entries(payload.classFees)) {
    const maxEnt = payload.classMaxEntries[ecId]
    const { error: classError } = await supabase
      .from('event_classes')
      .update({
        entry_fee: n(fee),
        max_entries: maxEnt ? (parseInt(maxEnt) || null) : null,
      } as object)
      .eq('id', ecId)
      .eq('tenant_id', THE_HANDLE_TENANT_ID)

    if (classError) {
      console.error(`[saveEventSettings] event_class ${ecId}:`, classError.message)
    }
  }

  revalidatePath(`/events/${payload.eventId}`)
  revalidatePath(`/events/${payload.eventId}/settings`)

  return { success: true }
}
