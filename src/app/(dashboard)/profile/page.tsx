import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { ProfileForm } from './profile-form'

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const admin = createAdminClient()

  // Find driver linked to this profile_id
  const { data: driverRaw } = await admin
    .from('drivers')
    .select('id, first_name, last_name, city, state, bio, avatar_url, is_claimed')
    .eq('profile_id', user.id)
    .maybeSingle()

  const driver = driverRaw as Record<string, unknown> | null

  let car: { car_number: string; color: string | null } | null = null

  if (driver) {
    const { data: carRaw } = await admin
      .from('cars')
      .select('car_number, color')
      .eq('driver_id', driver.id as string)
      .eq('is_primary', true)
      .maybeSingle()
    car = carRaw as { car_number: string; color: string | null } | null
  }

  // All unclaimed drivers at this track for the claiming flow
  const cookieStore = await cookies()
  const activeTenantId = cookieStore.get('active_tenant_id')?.value ?? null
  const { data: unclaimedRaw } = !driver && activeTenantId
    ? await admin
        .from('driver_track_history')
        .select('driver_id')
        .eq('tenant_id', activeTenantId)
    : { data: null }

  const unclaimedDriverIds = unclaimedRaw?.map(r => (r as Record<string, unknown>).driver_id as string) ?? []

  const { data: claimCandidatesRaw } = !driver && unclaimedDriverIds.length > 0
    ? await admin
        .from('drivers')
        .select('id, first_name, last_name, city, state')
        .in('id', unclaimedDriverIds)
        .is('profile_id', null)
        .eq('is_active', true)
        .order('last_name', { ascending: true })
    : { data: null }

  // Also get car numbers for candidates
  const candidateIds = (claimCandidatesRaw ?? []).map(d => (d as Record<string, unknown>).id as string)
  const { data: candidateCarsRaw } = candidateIds.length > 0
    ? await admin
        .from('cars')
        .select('driver_id, car_number')
        .in('driver_id', candidateIds)
        .eq('is_primary', true)
    : { data: null }

  const claimCandidates = (claimCandidatesRaw ?? []).map(d => {
    const dr = d as Record<string, unknown>
    const carMatch = (candidateCarsRaw ?? []).find(
      c => (c as Record<string, unknown>).driver_id === dr.id,
    ) as Record<string, unknown> | undefined
    return {
      id: dr.id as string,
      first_name: dr.first_name as string,
      last_name: dr.last_name as string,
      city: dr.city as string | null,
      state: dr.state as string | null,
      car_number: (carMatch?.car_number as string | null) ?? null,
    }
  })

  return (
    <div className="p-8 max-w-2xl">
      <ProfileForm
        userId={user.id}
        userEmail={user.email ?? ''}
        driver={driver ? {
          id: driver.id as string,
          first_name: driver.first_name as string,
          last_name: driver.last_name as string,
          city: driver.city as string | null,
          state: driver.state as string | null,
          bio: driver.bio as string | null,
          avatar_url: driver.avatar_url as string | null,
        } : null}
        car={car}
        claimCandidates={claimCandidates}
      />
    </div>
  )
}
