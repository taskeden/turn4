import { createAdminClient, createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import { PublicNavbar } from '@/components/nav/public-navbar'
import { NetworkFeed, type ActivityEvent } from '@/components/public/network-feed'

export const metadata: Metadata = {
  title: 'Feed — Turn4',
  description: 'Live activity from every track and driver on the Turn4 network.',
}

export const revalidate = 0

export default async function FeedPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const admin = createAdminClient()

  // Fetch initial 20 activities
  const { data: activitiesRaw } = await admin
    .from('activity_events')
    .select('id, verb, actor_driver_id, track_id, event_id, headline, payload, occurred_at')
    .eq('is_public', true)
    .order('occurred_at', { ascending: false })
    .limit(20)

  const activities = (activitiesRaw ?? []) as ActivityEvent[]

  // If logged in, fetch their follows for the Following tab
  let followedTrackIds: string[] = []
  let followedDriverIds: string[] = []

  if (user) {
    const { data: followsRaw } = await admin
      .from('follows')
      .select('followable_type, followable_id')
      .eq('follower_user_id', user.id)

    for (const f of followsRaw ?? []) {
      if ((f.followable_type as string) === 'track') followedTrackIds.push(f.followable_id as string)
      else if ((f.followable_type as string) === 'driver') followedDriverIds.push(f.followable_id as string)
    }
  }

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">
      <PublicNavbar currentPage="home" />

      <main className="max-w-2xl mx-auto px-5 py-12">
        <div className="mb-8">
          <p className="text-[11px] font-black text-[#ff5a1f] tracking-[0.18em] uppercase mb-2">Network</p>
          <h1 className="text-4xl font-black text-white">Racing Never Stops</h1>
          <p className="text-zinc-500 text-sm mt-2">Live activity from every track and driver on Turn4.</p>
        </div>

        <NetworkFeed
          initialActivities={activities}
          userId={user?.id ?? null}
          followedTrackIds={followedTrackIds}
          followedDriverIds={followedDriverIds}
          showTabs={!!user}
        />
      </main>

      <footer className="border-t border-white/[0.05] py-8 px-5 text-center mt-12">
        <a href="/" className="text-[11px] text-zinc-700 hover:text-zinc-400 transition-colors">
          Powered by <span className="font-bold text-[#ff5a1f]">Turn4</span>
        </a>
      </footer>
    </div>
  )
}
