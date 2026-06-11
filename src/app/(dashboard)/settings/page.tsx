import { createAdminClient, createClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { SettingsForm } from './settings-form'
import { EmbedSection } from './embed-section'
import { RaceFormatSection } from './race-format-section'
import { MembersSection } from './members-section'
import { normalizeRaceFormat } from '@/lib/race-format'
import { getTrackMembers } from '@/app/actions/settings'

export default async function SettingsPage() {
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()

  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()

  const [tenantResult, configResult, members] = await Promise.all([
    supabase.from('tenants').select('name, slug, city, state, description, website, phone, email, logo_url, primary_color').eq('id', activeTenantId).single(),
    supabase.from('tenant_config').select('config').eq('tenant_id', activeTenantId).maybeSingle(),
    getTrackMembers(),
  ])

  const tenant = tenantResult.data
  const config = (configResult.data?.config as Record<string, unknown>) ?? {}

  const tenantData = {
    name: (tenant?.name as string) ?? '',
    city: (tenant?.city as string | null) ?? null,
    state: (tenant?.state as string | null) ?? null,
    description: (tenant?.description as string | null) ?? null,
    website: (tenant?.website as string | null) ?? null,
    phone: (tenant?.phone as string | null) ?? null,
    email: (tenant?.email as string | null) ?? null,
    logo_url: (tenant?.logo_url as string | null) ?? null,
    primary_color: (tenant?.primary_color as string | null) ?? null,
  }

  const tenantSettingsRow = await supabase.from('tenants').select('settings').eq('id', activeTenantId).single()
  const tenantSettings = (tenantSettingsRow.data?.settings as Record<string, unknown>) ?? {}
  const raceFormat = normalizeRaceFormat(tenantSettings.race_format)

  const configData = {
    track_length_desc: (config.track_length_desc as string | null) ?? null,
    race_director: (config.race_director as string | null) ?? null,
    lapmonitor_track_id: (tenantSettings.lapmonitor_track_id as string | null) ?? null,
    social: (config.social as {
      facebook: string | null
      instagram: string | null
      youtube: string | null
    } | null) ?? null,
    cover_photo_url: (tenantSettings.cover_photo_url as string | null) ?? null,
    founded_year: (tenantSettings.founded_year as number | null) ?? null,
    admission_general: (tenantSettings.admission_general as number | null) ?? null,
    admission_pit: (tenantSettings.admission_pit as number | null) ?? null,
    directions_url: (tenantSettings.directions_url as string | null) ?? null,
    announcement_text: (tenantSettings.announcement_text as string | null) ?? null,
    announcement_active: !!(tenantSettings.announcement_active as boolean | null),
    youtube_embed_url: (tenantSettings.youtube_embed_url as string | null) ?? null,
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-black text-white">Track Settings</h1>
        <p className="text-zinc-500 mt-1 text-sm">Your track profile, branding, and public page configuration.</p>
      </div>
      <SettingsForm tenant={tenantData} config={configData} />
      <RaceFormatSection
        initialFormat={raceFormat}
        accentColor={tenantData.primary_color ?? '#E8651A'}
      />
      {tenant?.slug && (
        <EmbedSection slug={tenant.slug as string} />
      )}
      <div className="mt-8">
        <MembersSection initialMembers={members} currentUserId={user?.id ?? ''} />
      </div>
    </div>
  )
}
