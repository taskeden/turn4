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

export interface SessionConfig {
  enabled: boolean
  laps: number
}

export interface FormatSessions {
  hot_laps: SessionConfig
  qualifying: SessionConfig
  heat_races: SessionConfig
  dash: SessionConfig
  semi: SessionConfig
  b_main: SessionConfig
  c_main: SessionConfig
  lcq: SessionConfig
  consolation: SessionConfig
  feature: SessionConfig
}

export interface FormatData {
  sessions: FormatSessions
  qualifyingMethod: string
  invertOption: string
  invertCustom: number
  heatTransfers: number
  bMainTransfers: number
  cMainTransfers: number
  lcqTransfers: number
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
    user_metadata: { first_name: firstName, last_name: lastName },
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

  // Build the settings JSONB — stores format config and anything that doesn't fit a DB column
  const settings = {
    track_length: data.track.length || null,
    race_format: {
      hot_laps:    data.format.sessions.hot_laps,
      qualifying:  data.format.sessions.qualifying,
      heat_races:  data.format.sessions.heat_races,
      dash:        data.format.sessions.dash,
      semi:        data.format.sessions.semi,
      b_main:      data.format.sessions.b_main,
      c_main:      data.format.sessions.c_main,
      lcq:         data.format.sessions.lcq,
      consolation: data.format.sessions.consolation,
      feature:     data.format.sessions.feature,
    },
    qualifying_method: data.format.qualifyingMethod,
    invert: data.format.invertOption,
    invert_custom: data.format.invertCustom,
    transfers: {
      heat_to_feature: data.format.heatTransfers,
      b_main_to_feature: data.format.bMainTransfers,
      c_main_to_b_main: data.format.cMainTransfers,
      lcq_to_feature: data.format.lcqTransfers,
    },
    has_points_season: data.format.hasPointsSeason,
    has_financial_tracking: data.format.hasFinancialTracking,
  }

  const tenantInsert = {
    name: data.track.name,
    slug,
    type: 'track',
    country: 'US',
    is_active: true,
    plan: 'starter',
    surface: (['dirt', 'asphalt', 'both'].includes(data.track.surface) ? data.track.surface : 'dirt') as 'dirt' | 'asphalt' | 'both',
    shape: 'oval',
    city: data.track.city || null,
    state: data.track.state || null,
    logo_url: data.track.logoUrl || null,
    website: data.track.websiteUrl || null,
    phone: null,
    email: data.account.email || null,
    description: null,
    primary_color: data.track.primaryColor || null,
    settings,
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
    first_name: data.account.firstName,
    last_name: data.account.lastName,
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
