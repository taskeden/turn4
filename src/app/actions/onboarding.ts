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

// No longer creates the user — user creation now happens inside createTrack.
// Kept as an export so existing wizard imports don't break.
export async function signUpUser(
  _email: string,
  _password: string,
  _firstName: string,
  _lastName: string,
  _phone: string,
  _role: string,
): Promise<{ userId?: string; error?: string }> {
  return { userId: 'deferred' }
}

export async function createTrack(data: OnboardingSubmit): Promise<{ slug?: string; tenantId?: string; error?: string }> {
  const admin = createAdminClient()

  // STEP 1 — Sign up the auth user; the DB trigger creates the profile row automatically
  const anonClient = await createClient()
  const { data: authData, error: authError } = await anonClient.auth.signUp({
    email: data.account.email,
    password: data.account.password,
    options: {
      data: {
        first_name: data.account.firstName,
        last_name: data.account.lastName,
        role: 'track_admin',
      },
    },
  })
  if (authError) return { error: authError.message }
  const userId = authData.user?.id
  if (!userId) return { error: 'Failed to create account' }

  // STEP 2 — Confirm email immediately so the user can sign in without waiting
  await admin.auth.admin.updateUserById(userId, { email_confirm: true })

  // Wait for the auth trigger to fire, then update the profile
  await new Promise(resolve => setTimeout(resolve, 500))
  await admin
    .from('profiles')
    .update({
      role: 'track_admin',
      first_name: data.account.firstName,
      last_name: data.account.lastName,
    } as object)
    .eq('id', userId)

  // STEP 3 — Generate unique slug and create tenant
  const base = data.track.nickname?.trim() ? data.track.nickname : data.track.name
  let slug = toSlug(base)

  const { data: existing } = await admin.from('tenants').select('slug').eq('slug', slug)
  if (existing && existing.length > 0) {
    let suffix = 2
    while (true) {
      const candidate = `${slug}-${suffix}`
      const { data: check } = await admin.from('tenants').select('slug').eq('slug', candidate)
      if (!check || check.length === 0) {
        slug = candidate
        break
      }
      suffix++
    }
  }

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

  const { data: tenant, error: tenantError } = await admin
    .from('tenants')
    .insert({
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
    } as object)
    .select('id')
    .single()

  if (tenantError || !tenant) {
    return { error: tenantError?.message ?? 'Failed to create tenant' }
  }

  // STEP 4 — Create tenant membership
  await admin
    .from('tenant_memberships')
    .insert({
      profile_id: userId,
      tenant_id: tenant.id,
      role: 'track_admin',
      status: 'active',
    } as object)

  // STEP 5 — Create classes (capture IDs for points programs)
  const classIds: string[] = []
  for (let i = 0; i < data.classes.length; i++) {
    const cls = data.classes[i]
    const { data: created } = await admin.from('classes').insert({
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
    } as object).select('id').single()
    if (created) classIds.push(created.id as string)
  }

  // STEP 6 — Auto-create series + points programs if track wants points tracking
  if (data.format.hasPointsSeason && classIds.length > 0) {
    const year = new Date().getFullYear()
    const { data: series } = await admin
      .from('series')
      .insert({
        tenant_id: tenant.id,
        name: `${year} ${data.track.name} Championship`,
        year,
        is_active: true,
        description: null,
      } as object)
      .select('id')
      .single()

    if (series) {
      for (let i = 0; i < classIds.length; i++) {
        await admin.from('points_programs').insert({
          series_id: series.id as string,
          class_id: classIds[i],
          name: `${year} ${data.classes[i].name}`,
          points_structure: null,
        } as object)
      }
    }
  }

  // Sign the user in so the session cookie is set before they hit the dashboard
  await anonClient.auth.signInWithPassword({
    email: data.account.email,
    password: data.account.password,
  })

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
