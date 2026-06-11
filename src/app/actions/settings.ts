'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { revalidatePath } from 'next/cache'
import type { RaceFormat } from '@/lib/race-format'

export async function saveTrackSettings(formData: FormData): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const name = formData.get('name') as string
  const city = formData.get('city') as string
  const state = formData.get('state') as string
  const description = formData.get('description') as string
  const website = formData.get('website') as string
  const phone = formData.get('phone') as string
  const email = formData.get('email') as string
  const logoUrl = formData.get('logo_url') as string
  const primaryColor = formData.get('primary_color') as string

  const { error: tenantError } = await supabase
    .from('tenants')
    .update({
      name: name || undefined,
      city: city || null,
      state: state || null,
      description: description || null,
      website: website || null,
      phone: phone || null,
      email: email || null,
      logo_url: logoUrl || null,
      primary_color: primaryColor || null,
    } as object)
    .eq('id', tenantId)

  if (tenantError) return { error: tenantError.message }

  // Update social links and race format in tenant_config
  const facebook = formData.get('facebook') as string
  const instagram = formData.get('instagram') as string
  const youtube = formData.get('youtube') as string
  const trackLength = formData.get('track_length') as string
  const raceDirector = formData.get('race_director') as string
  const lapmonitorTrackId = formData.get('lapmonitor_track_id') as string

  // Fan page profile fields
  const coverPhotoUrl = formData.get('cover_photo_url') as string
  const foundedYearStr = formData.get('founded_year') as string
  const admissionGeneralStr = formData.get('admission_general') as string
  const admissionPitStr = formData.get('admission_pit') as string
  const directionsUrl = formData.get('directions_url') as string
  const announcementText = formData.get('announcement_text') as string
  const announcementActive = formData.get('announcement_active') === 'on'
  const youtubeEmbedUrl = formData.get('youtube_embed_url') as string

  const foundedYear = foundedYearStr ? parseInt(foundedYearStr) || null : null
  const admissionGeneral = admissionGeneralStr ? parseFloat(admissionGeneralStr) || null : null
  const admissionPit = admissionPitStr ? parseFloat(admissionPitStr) || null : null

  // Persist settings fields in tenants.settings JSONB
  const { data: tenantRow } = await supabase.from('tenants').select('settings').eq('id', tenantId).single()
  const existingTenantSettings = (tenantRow?.settings as Record<string, unknown>) ?? {}
  await supabase
    .from('tenants')
    .update({
      settings: {
        ...existingTenantSettings,
        lapmonitor_track_id: lapmonitorTrackId || existingTenantSettings.lapmonitor_track_id || null,
        cover_photo_url: coverPhotoUrl || null,
        founded_year: foundedYear,
        admission_general: admissionGeneral,
        admission_pit: admissionPit,
        directions_url: directionsUrl || null,
        announcement_text: announcementText || null,
        announcement_active: announcementActive,
        youtube_embed_url: youtubeEmbedUrl || null,
      },
    } as object)
    .eq('id', tenantId)

  // Fetch existing config
  const { data: existingConfig } = await supabase
    .from('tenant_config')
    .select('config')
    .eq('tenant_id', tenantId)
    .maybeSingle()

  const baseConfig = (existingConfig?.config as Record<string, unknown>) ?? {}

  const newConfig = {
    ...baseConfig,
    primary_color: primaryColor || baseConfig.primary_color,
    track_length_desc: trackLength || baseConfig.track_length_desc || null,
    race_director: raceDirector || baseConfig.race_director || null,
    lapmonitor_track_id: lapmonitorTrackId || baseConfig.lapmonitor_track_id || null,
    social: {
      facebook: facebook || null,
      instagram: instagram || null,
      youtube: youtube || null,
    },
  }

  if (existingConfig) {
    await supabase
      .from('tenant_config')
      .update({ config: newConfig })
      .eq('tenant_id', tenantId)
  } else {
    await supabase
      .from('tenant_config')
      .insert({ tenant_id: tenantId, config: newConfig })
  }

  revalidatePath('/settings')
  revalidatePath('/dashboard')
  return {}
}

export async function saveRaceFormat(format: RaceFormat): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const { data: tenantRow } = await supabase.from('tenants').select('settings').eq('id', tenantId).single()
  const existing = (tenantRow?.settings as Record<string, unknown>) ?? {}

  const { error } = await supabase
    .from('tenants')
    .update({ settings: { ...existing, race_format: format } } as object)
    .eq('id', tenantId)

  if (error) return { error: error.message }
  revalidatePath('/settings')
  return {}
}

export interface TrackMember {
  profileId: string
  email: string
  firstName: string
  lastName: string
  role: string
}

export async function getTrackMembers(): Promise<TrackMember[]> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const { data: memberships } = await supabase
    .from('tenant_memberships')
    .select('profile_id, role')
    .eq('tenant_id', tenantId)

  if (!memberships?.length) return []

  const profileIds = memberships.map(m => m.profile_id as string)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, email, first_name, last_name')
    .in('id', profileIds)

  return memberships.map(m => {
    const p = profiles?.find(p => p.id === m.profile_id)
    return {
      profileId: m.profile_id as string,
      email: (p?.email as string | null) ?? '',
      firstName: (p?.first_name as string | null) ?? '',
      lastName: (p?.last_name as string | null) ?? '',
      role: m.role as string,
    }
  })
}

export async function addTrackMember(email: string, role: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', email.toLowerCase().trim())
    .maybeSingle()

  if (!profile) return { error: 'No Turn4 account found for that email address' }

  const { error } = await supabase
    .from('tenant_memberships')
    .upsert({
      profile_id: profile.id as string,
      tenant_id: tenantId,
      role,
      status: 'active',
    } as object, { onConflict: 'profile_id,tenant_id' })

  if (error) return { error: error.message }
  revalidatePath('/settings')
  return {}
}

export async function removeTrackMember(profileId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const { error } = await supabase
    .from('tenant_memberships')
    .delete()
    .eq('profile_id', profileId)
    .eq('tenant_id', tenantId)

  if (error) return { error: error.message }
  revalidatePath('/settings')
  return {}
}

export async function saveFinancials(formData: FormData): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const eventId = formData.get('event_id') as string
  if (!eventId) return { error: 'Missing event ID' }

  const spectatorCount = parseInt(formData.get('spectator_count') as string) || 0
  const gateRevenue = parseFloat(formData.get('gate_revenue') as string) || 0
  const entryRevenue = parseFloat(formData.get('entry_revenue') as string) || 0
  const otherRevenue = parseFloat(formData.get('other_revenue') as string) || 0
  const totalPurse = parseFloat(formData.get('total_purse') as string) || 0
  const totalExpenses = parseFloat(formData.get('total_expenses') as string) || 0
  const notes = formData.get('notes') as string

  // Count entries for this event
  const { count: entryCount } = await supabase
    .from('entries')
    .select('*', { count: 'exact', head: true })
    .eq('event_id', eventId)

  const totalEntries = spectatorCount || entryCount || 0
  const netRevenue = gateRevenue + entryRevenue + otherRevenue - totalPurse - totalExpenses

  const { data: existing } = await supabase
    .from('event_financials')
    .select('id')
    .eq('event_id', eventId)
    .maybeSingle()

  if (existing) {
    const { error } = await supabase
      .from('event_financials')
      .update({
        total_entries: totalEntries,
        entry_revenue: entryRevenue,
        gate_revenue: gateRevenue,
        other_revenue: otherRevenue,
        total_purse: totalPurse,
        total_expenses: totalExpenses,
        net_revenue: netRevenue,
        notes: notes || null,
      } as object)
      .eq('event_id', eventId)
    if (error) return { error: error.message }
  } else {
    const { error } = await supabase
      .from('event_financials')
      .insert({
        event_id: eventId,
        tenant_id: tenantId,
        total_entries: totalEntries,
        entry_revenue: entryRevenue,
        gate_revenue: gateRevenue,
        other_revenue: otherRevenue,
        total_purse: totalPurse,
        total_expenses: totalExpenses,
        net_revenue: netRevenue,
        notes: notes || null,
      } as object)
    if (error) return { error: error.message }
  }

  revalidatePath('/financials')
  return {}
}
