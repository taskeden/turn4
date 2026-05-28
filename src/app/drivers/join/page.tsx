import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { DriverSignupForm } from './driver-signup-form'
import { JoinClient } from './join-client'

export default async function DriversJoinPage({
  searchParams,
}: {
  searchParams: Promise<{ claim?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { claim: claimId } = await searchParams

  // ── Unauthenticated: show the full signup + profile creation form ──
  if (!user) {
    return (
      <div className="min-h-screen bg-[#1A1A1A] text-white">
        {/* Header */}
        <div className="border-b border-white/[0.05] px-5 h-14 flex items-center">
          <a href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#E8651A] flex items-center justify-center">
              <span className="text-black font-black text-[11px]">T4</span>
            </div>
            <span className="font-black text-white tracking-tight text-sm">TURN4</span>
          </a>
        </div>

        <div className="max-w-md mx-auto px-5 pt-12 pb-24">
          {/* Hero */}
          <div className="mb-10">
            <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2">Join the Network</p>
            <h1 className="text-4xl font-black text-white leading-tight mb-3">
              Create Your<br />Driver Profile
            </h1>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Your career profile — race history, standings, and stats — all in one place. Free forever.
            </p>
          </div>

          <DriverSignupForm />

          <p className="text-center text-sm text-zinc-600 mt-8">
            Already have an account?{' '}
            <a href="/login" className="text-[#E8651A] hover:text-white transition-colors">Sign in →</a>
          </p>
        </div>
      </div>
    )
  }

  // ── Authenticated: if already a driver, go straight to profile ──
  const admin = createAdminClient()

  if (!claimId) {
    const { data: profile } = await admin
      .from('profiles')
      .select('is_driver, driver_id')
      .eq('id', user.id)
      .single()
    if (profile?.is_driver && profile?.driver_id) {
      redirect('/my-profile')
    }
  }

  let preselected: {
    id: string; first_name: string; last_name: string
    city: string | null; state: string | null; car_number: string | null
  } | null = null

  if (claimId) {
    const { data: d } = await admin
      .from('drivers')
      .select('id, first_name, last_name, city, state')
      .eq('id', claimId)
      .is('profile_id', null)
      .single()
    if (d) {
      const { data: car } = await admin
        .from('cars').select('car_number')
        .eq('driver_id', claimId).eq('is_primary', true).maybeSingle()
      preselected = {
        ...(d as { id: string; first_name: string; last_name: string; city: string | null; state: string | null }),
        car_number: (car?.car_number as string | null) ?? null,
      }
    }
  }

  const { data: unclaimedRaw } = await admin
    .from('drivers')
    .select('id, first_name, last_name, city, state')
    .is('profile_id', null)
    .eq('is_active', true)
    .order('last_name')
    .limit(200)

  const unclaimed = (unclaimedRaw ?? []) as {
    id: string; first_name: string; last_name: string; city: string | null; state: string | null
  }[]

  const unclaimedIds = unclaimed.map(d => d.id)
  const { data: carsRaw } = unclaimedIds.length > 0
    ? await admin.from('cars').select('driver_id, car_number').in('driver_id', unclaimedIds).eq('is_primary', true)
    : { data: [] }

  const carMap: Record<string, string> = {}
  for (const c of (carsRaw ?? []) as { driver_id: string; car_number: string }[]) {
    carMap[c.driver_id] = c.car_number
  }

  const candidates = unclaimed.map(d => ({ ...d, car_number: carMap[d.id] ?? null }))

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">
      <div className="border-b border-white/[0.05] px-5 h-14 flex items-center">
        <a href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#E8651A] flex items-center justify-center">
            <span className="text-black font-black text-[11px]">T4</span>
          </div>
          <span className="font-black text-white tracking-tight text-sm">TURN4</span>
        </a>
      </div>

      <div className="max-w-lg mx-auto px-5 pt-12 pb-24">
        <div className="mb-8">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2">Set Up</p>
          {preselected ? (
            <>
              <h1 className="text-3xl font-black text-white mb-2">Claim Your Profile</h1>
              <p className="text-zinc-400 text-sm">Confirm this is your driver record.</p>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-black text-white mb-2">Set Up Your Driver Profile</h1>
              <p className="text-zinc-400 text-sm">Find your existing record or create a new profile.</p>
            </>
          )}
        </div>

        <JoinClient
          userId={user.id}
          userEmail={user.email ?? ''}
          candidates={candidates}
          preselected={preselected}
        />
      </div>
    </div>
  )
}
