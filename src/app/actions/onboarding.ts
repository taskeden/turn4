'use server'

import { createAdminClient, createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'

export interface AccountData {
  firstName: string
  lastName: string
  email: string
  password: string
  phone: string
  role: string
}

export interface TrackData {
  name: string
  nickname: string
  city: string
  state: string
  surface: string
  length: string
  primaryColor: string
  logoUrl: string
  websiteUrl: string
  slug: string
}

export interface FormatData {
  raceFormat: string
  heatLaps: string
  featureLaps: string
  hasPointsSeason: boolean
  hasFinancialTracking: boolean
}

export interface OnboardingSubmit {
  userId: string
  account: AccountData
  track: TrackData
  format: FormatData
  classes: { name: string; shortName: string; color: string }[]
  firstEvent: {
    skip: boolean
    name: string
    date: string
    entryFee: string
    featureLaps: string
    selectedClassNames: string[]
  }
}

function toSlug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export async function signUpUser(
  email: string,
  password: string,
  firstName: string,
  lastName: string,
  phone: string,
  role: string,
): Promise<{ userId?: string; error?: string }> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: firstName + ' ' + lastName },
  })
  if (error) {
    if (error.message.toLowerCase().includes('already')) {
      return { error: 'already_exists' }
    }
    return { error: error.message }
  }

  const userId = data.user.id

  // Sign the user in so the session cookie is set before they hit the dashboard
  const ssrClient = await createClient()
  await ssrClient.auth.signInWithPassword({ email, password })

  return { userId }
}

export async function createTrack(data: OnboardingSubmit): Promise<{ slug?: string; tenantId?: string; error?: string }> {
  const supabase = createAdminClient()

  const base = data.track.nickname?.trim() ? data.track.nickname : data.track.name
  let slug = toSlug(base)

  const { data: existing } = await supabase.from('tenants').select('slug').eq('slug', slug)
  if (existing && existing.length > 0) {
    let suffix = 2
    while (true) {
      const candidate = `${slug}-${suffix}`
      const { data: check } = await supabase.from('tenants').select('slug').eq('slug', candidate)
      if (!check || check.length === 0) {
        slug = candidate
        break
      }
      suffix++
    }
  }

  const tenantInsert = {
    name: data.track.name,
    slug,
    track_type: 'dirt_oval',
    country: 'US',
    timezone: 'America/Chicago',
    is_active: true,
    surface: data.track.surface === 'both' ? 'dirt' : (data.track.surface as 'dirt' | 'asphalt' | 'concrete' | null),
    shape: 'oval',
    city: data.track.city || null,
    state: data.track.state || null,
    logo_url: data.track.logoUrl || null,
    website: data.track.websiteUrl || null,
    phone: null,
    email: data.account.email || null,
    description: null,
    primary_color: data.track.primaryColor || null,
  }

  const { data: tenant, error: tenantError } = await supabase
    .from('tenants')
    .insert(tenantInsert as object)
    .select('id')
    .single()

  if (tenantError || !tenant) {
    return { error: tenantError?.message ?? 'Failed to create tenant' }
  }

  const profileInsert = {
    id: data.userId,
    tenant_id: tenant.id,
    role: 'track_admin',
    full_name: data.account.firstName + ' ' + data.account.lastName,
    email: data.account.email || null,
    phone: data.account.phone || null,
    avatar_url: null,
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .insert(profileInsert as object)

  if (profileError) {
    return { error: profileError.message }
  }

  for (let i = 0; i < data.classes.length; i++) {
    const cls = data.classes[i]
    const classInsert = {
      tenant_id: tenant.id,
      name: cls.name,
      short_name: cls.shortName || null,
      color: cls.color || null,
      status: 'active',
      sort_order: i,
      kart_type: null,
      min_weight: null,
      max_weight: null,
      min_age: null,
      max_age: null,
    }
    await supabase.from('classes').insert(classInsert as object)
  }

  if (!data.firstEvent.skip && data.firstEvent.name && data.firstEvent.date) {
    const eventSlug = toSlug(data.firstEvent.name) + '-' + Date.now()

    const eventInsert = {
      tenant_id: tenant.id,
      name: data.firstEvent.name,
      slug: eventSlug,
      event_type: 'points_race',
      start_date: new Date(data.firstEvent.date).toISOString(),
      status: 'draft',
      is_public: false,
      featured: false,
      description: null,
      end_date: null,
      gates_open_at: null,
      hot_laps_at: null,
      racing_starts_at: null,
      surface_condition: null,
      weather_temp_f: null,
      weather_notes: null,
      registration_opens_at: null,
      registration_closes_at: null,
      max_entries: null,
      pit_passes_available: null,
      spectator_capacity: null,
      pit_pass_price: null,
      spectator_price: null,
      spectator_price_child: null,
      total_purse: null,
      flyer_url: null,
      hero_image_url: null,
      sanctioning_body: null,
      sanction_number: null,
      notes: null,
    }

    const { data: event, error: eventError } = await supabase
      .from('events')
      .insert(eventInsert as object)
      .select('id')
      .single()

    if (!eventError && event) {
      const { data: createdClasses } = await supabase
        .from('classes')
        .select('id,name')
        .eq('tenant_id', tenant.id)

      if (createdClasses) {
        for (const cls of createdClasses) {
          const clsName = cls.name as string
          if (data.firstEvent.selectedClassNames.includes(clsName)) {
            const ecInsert = {
              event_id: event.id,
              tenant_id: tenant.id,
              class_id: cls.id,
              entry_fee: data.firstEvent.entryFee ? parseFloat(data.firstEvent.entryFee) : null,
              max_entries: null,
              laps: data.firstEvent.featureLaps ? parseInt(data.firstEvent.featureLaps, 10) : null,
              purse: null,
              session_minutes: null,
            }
            await supabase.from('event_classes').insert(ecInsert as object)
          }
        }
      }
    }
  }

  // Set the active tenant cookie so the dashboard immediately scopes to this track
  const cookieStore = await cookies()
  cookieStore.set('active_tenant_id', tenant.id as string, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  })

  revalidatePath('/')
  return { slug, tenantId: tenant.id as string }
}
