'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { revalidatePath } from 'next/cache'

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
  const heatLaps = formData.get('heat_laps') as string
  const bMainLaps = formData.get('bmain_laps') as string
  const featureLaps = formData.get('feature_laps') as string
  const heatTransfer = formData.get('heat_transfer') as string
  const bMainTransfer = formData.get('bmain_transfer') as string

  // Fetch existing config
  const { data: existingConfig } = await supabase
    .from('tenant_config')
    .select('config')
    .eq('tenant_id', tenantId)
    .maybeSingle()

  const baseConfig = (existingConfig?.config as Record<string, unknown>) ?? {}

  const lapmonitorTrackId = formData.get('lapmonitor_track_id') as string

  // Also persist lapmonitor_track_id in tenants.settings JSONB
  const { data: tenantRow } = await supabase.from('tenants').select('settings').eq('id', tenantId).single()
  const existingTenantSettings = (tenantRow?.settings as Record<string, unknown>) ?? {}
  await supabase
    .from('tenants')
    .update({
      settings: {
        ...existingTenantSettings,
        lapmonitor_track_id: lapmonitorTrackId || existingTenantSettings.lapmonitor_track_id || null,
      },
    } as object)
    .eq('id', tenantId)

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
    race_format_defaults: {
      heat_laps: heatLaps ? parseInt(heatLaps) : 10,
      bmain_laps: bMainLaps ? parseInt(bMainLaps) : 12,
      feature_laps: featureLaps ? parseInt(featureLaps) : 20,
      heat_transfer: heatTransfer ? parseInt(heatTransfer) : 6,
      bmain_transfer: bMainTransfer ? parseInt(bMainTransfer) : 4,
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
