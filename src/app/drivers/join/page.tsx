import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { JoinClient } from './join-client'

export default async function DriversJoinPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const admin = createAdminClient()

  // Get all tracks to let them pick one
  const { data: tenantsRaw } = await admin
    .from('tenants')
    .select('id, name, slug')
    .eq('is_active', true)
    .order('name')

  const tenants = (tenantsRaw ?? []) as { id: string; name: string; slug: string }[]

  // Get unclaimed drivers across all tracks
  const { data: unclaimedRaw } = await admin
    .from('drivers')
    .select('id, first_name, last_name, city, state')
    .is('profile_id', null)
    .eq('is_active', true)
    .order('last_name')
    .limit(200)

  const unclaimed = (unclaimedRaw ?? []) as { id: string; first_name: string; last_name: string; city: string | null; state: string | null }[]

  // Get car numbers for unclaimed drivers
  const unclaimedIds = unclaimed.map(d => d.id)
  const { data: carsRaw } = unclaimedIds.length > 0
    ? await admin.from('cars').select('driver_id, car_number').in('driver_id', unclaimedIds).eq('is_primary', true)
    : { data: [] }

  const carMap: Record<string, string> = {}
  for (const c of (carsRaw ?? []) as { driver_id: string; car_number: string }[]) {
    carMap[c.driver_id] = c.car_number
  }

  const candidates = unclaimed.map(d => ({
    ...d,
    car_number: carMap[d.id] ?? null,
  }))

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white flex flex-col items-center justify-start pt-16 px-4">
      <div className="w-full max-w-lg">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-7 h-7 rounded-lg bg-[#E8651A] flex items-center justify-center">
            <span className="text-black font-black text-[11px]">T4</span>
          </div>
          <span className="font-black text-white tracking-tight">TURN4</span>
        </div>

        <h1 className="text-3xl font-black text-white mb-2">Set Up Your Driver Profile</h1>
        <p className="text-zinc-400 mb-8">Find your name from the track records, or create a new profile.</p>

        <JoinClient
          userId={user.id}
          userEmail={user.email ?? ''}
          candidates={candidates}
          tenants={tenants}
        />
      </div>
    </div>
  )
}
