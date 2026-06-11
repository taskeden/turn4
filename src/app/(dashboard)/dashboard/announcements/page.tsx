import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { getTrackAnnouncements } from '@/app/actions/announcements-track'
import { AnnouncementsClient } from './announcements-client'

export default async function AnnouncementsPage() {
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()

  const [announcements, followerResult] = await Promise.all([
    getTrackAnnouncements(),
    supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('followable_type', 'track')
      .eq('followable_id', activeTenantId),
  ])

  const followerCount = followerResult.count ?? 0

  return (
    <div className="p-6 md:p-8 max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Announcements</h1>
        <p className="text-zinc-500 text-sm mt-1">
          Send updates to your track followers — rain outs, schedule changes, special events.
        </p>
      </div>

      <AnnouncementsClient
        initialAnnouncements={announcements}
        followerCount={followerCount}
      />
    </div>
  )
}
