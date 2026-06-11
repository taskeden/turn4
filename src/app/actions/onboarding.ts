'use server'

import { createAdminClient, createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { logActivity } from '@/lib/activity'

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

export interface RaceSession {
  id: string
  name: string
  type: string
  enabled: boolean
  duration_type: 'laps' | 'minutes'
  duration: number
  sort_order: number
}

export interface FormatData {
  raceFormat: {
    sessions: RaceSession[]
    max_transfer_to_feature: number
    qualifying_method: string
  }
  invertOption: string
  invertCustom: number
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

// No longer creates the user — kept so existing imports don't break.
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

  // STEP 1 — Create auth user; DB trigger auto-creates the profile row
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

  if (authError) {
    const msg = authError.message?.toLowerCase() ?? ''
    if (msg.includes('already registered') || msg.includes('already exists') || msg.includes('unique constraint')) {
      return { error: 'EMAIL_EXISTS' }
    }
    return { error: authError.message }
  }

  const userId = authData.user?.id
  if (!userId) return { error: 'Failed to create account' }

  // STEP 2 — Confirm email so the user can sign in immediately
  await admin.auth.admin.updateUserById(userId, { email_confirm: true })

  // Wait for auth trigger, then update profile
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
      if (!check || check.length === 0) { slug = candidate; break }
      suffix++
    }
  }

  const settings = {
    track_length: data.track.length || null,
    race_format: data.format.raceFormat,
    invert: data.format.invertOption,
    invert_custom: data.format.invertCustom,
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

  // STEP 5 — Create classes (track ID → name mapping for first event)
  const classIds: string[] = []
  const classIdByName: Record<string, string> = {}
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
    if (created) {
      classIds.push(created.id as string)
      classIdByName[cls.name] = created.id as string
    }
  }

  // STEP 6 — Create series + points programs if track wants points tracking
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

  // STEP 7 — Create first event if requested
  if (!data.firstEvent.skip && data.firstEvent.name && data.firstEvent.date) {
    const eventSlug = toSlug(data.firstEvent.name)
    const featureLaps = parseInt(data.firstEvent.featureLaps || '20', 10)
    const entryFee = parseFloat(data.firstEvent.entryFee || '0') || null

    const { data: event } = await admin
      .from('events')
      .insert({
        tenant_id: tenant.id,
        name: data.firstEvent.name,
        slug: eventSlug,
        event_type: 'race_night',
        start_date: data.firstEvent.date,
        status: 'scheduled',
        description: null,
        surface_condition: null,
        spectator_price: null,
        pit_pass_price: null,
        total_purse: null,
        settings: null,
      } as object)
      .select('id')
      .single()

    if (event) {
      // Use selected classes, or all classes if none were selected
      const selectedNames = data.firstEvent.selectedClassNames.length > 0
        ? data.firstEvent.selectedClassNames
        : data.classes.map(c => c.name)

      for (const className of selectedNames) {
        const classId = classIdByName[className]
        if (!classId) continue
        await admin.from('event_classes').insert({
          event_id: event.id,
          class_id: classId,
          tenant_id: tenant.id,
          status: 'active',
          feature_laps: isNaN(featureLaps) ? 20 : featureLaps,
          entry_fee: entryFee,
          heat_race_laps: null,
          b_main_laps: null,
          total_purse: null,
          purse_breakdown: null,
        } as object)
      }
    }
  }

  // Sign the user in so the session cookie is set before they hit the dashboard
  await anonClient.auth.signInWithPassword({
    email: data.account.email,
    password: data.account.password,
  })

  // Set active tenant cookie so the dashboard immediately scopes to this track
  const cookieStore = await cookies()
  cookieStore.set('active_tenant_id', tenant.id as string, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  })

  // Log track_joined activity
  void logActivity({
    verb: 'track_joined',
    headline: `${data.track.name} joined the Turn4 network`,
    trackId: tenant.id as string,
    payload: {
      track_name: data.track.name,
      track_slug: slug,
      city: data.track.city || null,
      state: data.track.state || null,
      primary_color: data.track.primaryColor || null,
    },
  })

  revalidatePath('/')
  return { slug, tenantId: tenant.id as string }
}
