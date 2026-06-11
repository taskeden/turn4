import { createAdminClient, createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import DriversSearch from './drivers-search'
import { PublicNavbar } from '@/components/nav/public-navbar'

export const metadata: Metadata = {
  title: 'Drivers — Turn4',
  description: 'Browse every driver in the Turn4 network. Find career stats, race history, and standings for any driver.',
}

export const revalidate = 60

export default async function DriversPage() {
  const clientSupabase = await createClient()
  const { data: { user } } = await clientSupabase.auth.getUser()
  const supabase = createAdminClient()

  const { data: drivers } = await supabase
    .from('drivers')
    .select('id, first_name, last_name, city, state, avatar_url, number_graphic_url, career_starts, career_wins, is_active, profile_color')
    .eq('is_active', true)
    .order('last_name', { ascending: true })

  const driverIds = drivers?.map(d => d.id as string) ?? []

  const [carsRes, followCountsRes, userFollowsRes] = await Promise.all([
    driverIds.length > 0
      ? supabase
          .from('cars')
          .select('driver_id, car_number, color')
          .in('driver_id', driverIds)
          .eq('is_primary', true)
      : Promise.resolve({ data: [] as { driver_id: string; car_number: string; color: string | null }[] }),
    driverIds.length > 0
      ? supabase
          .from('follows')
          .select('followable_id')
          .eq('followable_type', 'driver')
          .in('followable_id', driverIds)
      : Promise.resolve({ data: [] as { followable_id: string }[] }),
    user && driverIds.length > 0
      ? supabase
          .from('follows')
          .select('followable_id')
          .eq('follower_user_id', user.id)
          .eq('followable_type', 'driver')
          .in('followable_id', driverIds)
      : Promise.resolve({ data: [] as { followable_id: string }[] }),
  ])

  const cars = carsRes.data ?? []

  const followerCountByDriver: Record<string, number> = {}
  for (const f of followCountsRes.data ?? []) {
    const did = f.followable_id as string
    followerCountByDriver[did] = (followerCountByDriver[did] ?? 0) + 1
  }

  const followedDriverIds = new Set((userFollowsRes.data ?? []).map(f => f.followable_id as string))

  const driversWithCars = (drivers ?? []).map(d => ({
    id: d.id as string,
    firstName: d.first_name as string,
    lastName: d.last_name as string,
    city: (d.city as string | null) ?? null,
    state: (d.state as string | null) ?? null,
    avatarUrl: (d.avatar_url as string | null) ?? null,
    numberGraphicUrl: (d.number_graphic_url as string | null) ?? null,
    carNumber: cars.find(c => c.driver_id === d.id)?.car_number ?? '?',
    carColor: cars.find(c => c.driver_id === d.id)?.color ?? '#E8651A',
    profileColor: (d.profile_color as string | null) ?? undefined,
    starts: (d.career_starts as number | null) ?? 0,
    wins: (d.career_wins as number | null) ?? 0,
    followerCount: followerCountByDriver[d.id as string] ?? 0,
    isFollowing: followedDriverIds.has(d.id as string),
  }))

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">
      <PublicNavbar currentPage="drivers" />

      <main className="max-w-7xl mx-auto px-5 py-12">
        <div className="mb-10">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2">Network</p>
          <h1 className="text-4xl font-black text-white mb-3">Drivers of Turn4</h1>
          <p className="text-zinc-500 text-sm">
            {driversWithCars.length} {driversWithCars.length === 1 ? 'driver' : 'drivers'} — career stats, results, and standings
          </p>
        </div>

        {driversWithCars.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-6 py-16 text-center">
            <p className="text-zinc-400 text-sm mb-3">No drivers yet — be the first!</p>
            <a
              href="/drivers/join"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-sm font-bold text-white transition-colors"
              style={{ background: '#E8651A' }}
            >
              Create your driver profile →
            </a>
          </div>
        ) : (
          <DriversSearch drivers={driversWithCars} userId={user?.id ?? null} />
        )}
      </main>

      <footer className="border-t border-white/[0.05] py-8 px-5 text-center mt-12">
        <a href="/" className="text-[11px] text-zinc-700 hover:text-zinc-400 transition-colors">
          Powered by <span className="font-bold text-[#E8651A]">Turn4</span>
        </a>
      </footer>
    </div>
  )
}
