'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export interface ActivityEvent {
  id: string
  verb: string
  actor_driver_id: string | null
  track_id: string | null
  event_id: string | null
  headline: string
  payload: Record<string, unknown>
  occurred_at: string
}

interface FeedCard {
  activity: ActivityEvent
  isNew?: boolean
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function EventCompletedCard({ activity }: { activity: ActivityEvent }) {
  const p = activity.payload as {
    event_name?: string
    track_name?: string
    track_slug?: string
    field_size?: number
    podium?: { position: number; driver_name: string; car_number: string; car_color: string }[]
  }

  const podium = p.podium ?? []

  return (
    <div className="bg-[#2D2D2D] border border-zinc-800 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#ff5a1f] font-bold uppercase tracking-wide">
            {p.track_name ?? 'Track'}
          </p>
          <p className="font-black text-white mt-0.5 leading-snug">{p.event_name ?? 'Race Night'}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-[10px] text-zinc-600">{relativeTime(activity.occurred_at)}</p>
          {p.field_size != null && (
            <p className="text-[10px] text-zinc-500 mt-0.5">{p.field_size} karts</p>
          )}
        </div>
      </div>

      {podium.length > 0 && (
        <div className="divide-y divide-zinc-800/60">
          {podium.slice(0, 3).map(row => (
            <div key={row.position} className={`flex items-center gap-3 px-5 py-3 ${row.position === 1 ? 'bg-yellow-950/10' : ''}`}>
              <span className={`text-sm font-black w-4 tabular-nums flex-shrink-0 ${row.position === 1 ? 'text-yellow-400' : 'text-zinc-600'}`}>
                {row.position}
              </span>
              <span
                className="inline-flex items-center justify-center min-w-[2rem] px-1.5 py-0.5 rounded text-xs font-black border flex-shrink-0"
                style={{
                  color: row.car_color,
                  borderColor: `${row.car_color}40`,
                  backgroundColor: `${row.car_color}12`,
                }}
              >
                {row.car_number}
              </span>
              <span className={`text-sm font-semibold flex-1 truncate ${row.position === 1 ? 'text-white' : 'text-zinc-400'}`}>
                {row.driver_name}
              </span>
              {row.position === 1 && (
                <span className="text-[9px] font-black text-yellow-400 tracking-widest flex-shrink-0">WINNER</span>
              )}
            </div>
          ))}
        </div>
      )}

      {p.track_slug && (
        <div className="px-5 py-3 border-t border-zinc-800">
          <a
            href={`/${p.track_slug}`}
            className="text-xs text-zinc-500 hover:text-[#ff5a1f] transition-colors font-semibold"
          >
            View Results →
          </a>
        </div>
      )}
    </div>
  )
}

function DriverWonCard({ activity }: { activity: ActivityEvent }) {
  const p = activity.payload as {
    driver_name?: string
    driver_id?: string
    car_number?: string
    car_color?: string
    event_name?: string
    track_name?: string
    track_slug?: string
  }

  const color = p.car_color ?? '#ff5a1f'

  return (
    <div className="bg-[#2D2D2D] border border-zinc-800 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 flex items-center gap-4">
        <div
          className="w-14 h-14 rounded-xl flex items-center justify-center text-xl font-black flex-shrink-0"
          style={{ backgroundColor: `${color}15`, color }}
        >
          {p.car_number ?? '?'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-sm text-yellow-400">🏆</span>
            <p className="font-black text-white truncate">{p.driver_name ?? 'Driver'}</p>
          </div>
          <p className="text-xs text-zinc-500 truncate">
            Won the feature · {p.track_name ?? ''} · {p.event_name ?? ''}
          </p>
          <p className="text-[10px] text-zinc-600 mt-1">{relativeTime(activity.occurred_at)}</p>
        </div>
      </div>
      {p.driver_id && (
        <div className="px-5 pb-3 border-t border-zinc-800 pt-2">
          <a
            href={`/drivers/${p.driver_id}`}
            className="text-xs text-zinc-500 hover:text-[#ff5a1f] transition-colors font-semibold"
          >
            View Driver →
          </a>
        </div>
      )}
    </div>
  )
}

function DriverJoinedCard({ activity }: { activity: ActivityEvent }) {
  const p = activity.payload as {
    driver_name?: string
    driver_id?: string
    car_number?: string
    car_color?: string
  }

  const color = p.car_color ?? '#ff5a1f'

  return (
    <div className="bg-[#2D2D2D] border border-zinc-800 rounded-2xl p-5 flex items-center gap-4">
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-black flex-shrink-0"
        style={{ backgroundColor: `${color}15`, color }}
      >
        {p.car_number && p.car_number !== '0' ? p.car_number : '?'}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-white truncate">{activity.headline}</p>
        <p className="text-[10px] text-zinc-600 mt-0.5">{relativeTime(activity.occurred_at)}</p>
      </div>
      {p.driver_id && (
        <a
          href={`/drivers/${p.driver_id}`}
          className="text-xs text-zinc-500 hover:text-[#ff5a1f] transition-colors font-semibold flex-shrink-0"
        >
          View →
        </a>
      )}
    </div>
  )
}

function TrackJoinedCard({ activity }: { activity: ActivityEvent }) {
  const p = activity.payload as {
    track_name?: string
    track_slug?: string
    city?: string
    state?: string
    primary_color?: string
  }

  const color = p.primary_color ?? '#ff5a1f'

  return (
    <div className="bg-[#2D2D2D] border border-zinc-800 rounded-2xl p-5 flex items-center gap-4">
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center text-xl font-black flex-shrink-0"
        style={{ backgroundColor: `${color}15`, color }}
      >
        {(p.track_name?.[0] ?? 'T').toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-white truncate">{activity.headline}</p>
        {(p.city || p.state) && (
          <p className="text-xs text-zinc-500 mt-0.5 truncate">
            {[p.city, p.state].filter(Boolean).join(', ')}
          </p>
        )}
        <p className="text-[10px] text-zinc-600 mt-0.5">{relativeTime(activity.occurred_at)}</p>
      </div>
      {p.track_slug && (
        <a
          href={`/${p.track_slug}`}
          className="text-xs text-zinc-500 hover:text-[#ff5a1f] transition-colors font-semibold flex-shrink-0"
        >
          View →
        </a>
      )}
    </div>
  )
}

function ActivityCard({ activity, isNew }: { activity: ActivityEvent; isNew?: boolean }) {
  return (
    <div className={`relative transition-all ${isNew ? 'ring-1 ring-[#ff5a1f]/30 rounded-2xl' : ''}`}>
      {isNew && (
        <div className="absolute -top-2 left-4 text-[9px] font-black text-[#ff5a1f] bg-[#1A1A1A] px-2 py-0.5 rounded-full border border-[#ff5a1f]/30 tracking-widest z-10">
          NEW
        </div>
      )}
      {activity.verb === 'event_completed' && <EventCompletedCard activity={activity} />}
      {activity.verb === 'driver_won' && <DriverWonCard activity={activity} />}
      {activity.verb === 'driver_joined' && <DriverJoinedCard activity={activity} />}
      {activity.verb === 'track_joined' && <TrackJoinedCard activity={activity} />}
      {!['event_completed', 'driver_won', 'driver_joined', 'track_joined'].includes(activity.verb) && (
        <div className="bg-[#2D2D2D] border border-zinc-800 rounded-2xl px-5 py-4">
          <p className="text-sm text-zinc-300">{activity.headline}</p>
          <p className="text-[10px] text-zinc-600 mt-1">{relativeTime(activity.occurred_at)}</p>
        </div>
      )}
    </div>
  )
}

interface NetworkFeedProps {
  initialActivities: ActivityEvent[]
  userId: string | null
  followedTrackIds?: string[]
  followedDriverIds?: string[]
  showTabs?: boolean
}

export function NetworkFeed({
  initialActivities,
  userId,
  followedTrackIds = [],
  followedDriverIds = [],
  showTabs = false,
}: NetworkFeedProps) {
  const [activeTab, setActiveTab] = useState<'following' | 'all'>(
    showTabs && (followedTrackIds.length > 0 || followedDriverIds.length > 0) ? 'following' : 'all'
  )
  const [allActivities, setAllActivities] = useState<FeedCard[]>(
    initialActivities.map(a => ({ activity: a }))
  )
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(initialActivities.length === 20)
  const [loading, setLoading] = useState(false)
  const newIdsRef = useRef(new Set<string>())

  // Filter for Following tab
  const visibleActivities = activeTab === 'following'
    ? allActivities.filter(({ activity }) =>
        (activity.track_id != null && followedTrackIds.includes(activity.track_id)) ||
        (activity.actor_driver_id != null && followedDriverIds.includes(activity.actor_driver_id))
      )
    : allActivities

  // Realtime subscription
  useEffect(() => {
    const supabase = createClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const channel = (supabase as any)
      .channel('activity-feed-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'activity_events',
          filter: 'is_public=eq.true',
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          const newActivity = payload.new as ActivityEvent
          if (!newActivity?.id) return
          newIdsRef.current.add(newActivity.id)
          setAllActivities(prev => {
            if (prev.some(({ activity }) => activity.id === newActivity.id)) return prev
            return [{ activity: newActivity, isNew: true }, ...prev]
          })
          // Clear "new" highlight after 10s
          setTimeout(() => {
            newIdsRef.current.delete(newActivity.id)
            setAllActivities(prev =>
              prev.map(fc => fc.activity.id === newActivity.id ? { ...fc, isNew: false } : fc)
            )
          }, 10000)
        }
      )
      .subscribe()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return () => { void (supabase as any).removeChannel(channel) }
  }, [])

  async function loadMore() {
    if (loading) return
    setLoading(true)
    try {
      const supabase = createClient()
      const nextPage = page + 1
      const offset = nextPage * 20 - 20

      // Fetch next page from activity_events
      const { data } = await supabase
        .from('activity_events')
        .select('id, verb, actor_driver_id, track_id, event_id, headline, payload, occurred_at')
        .eq('is_public', true)
        .order('occurred_at', { ascending: false })
        .range(offset, offset + 19)

      const newItems = (data ?? []) as ActivityEvent[]
      if (newItems.length < 20) setHasMore(false)
      setAllActivities(prev => {
        const existingIds = new Set(prev.map(fc => fc.activity.id))
        const fresh = newItems.filter(a => !existingIds.has(a.id))
        return [...prev, ...fresh.map(a => ({ activity: a }))]
      })
      setPage(nextPage)
    } finally {
      setLoading(false)
    }
  }

  const followingEmpty = activeTab === 'following' && visibleActivities.length === 0

  return (
    <div>
      {showTabs && userId && (
        <div className="flex gap-1 mb-6 bg-zinc-900 rounded-xl p-1 w-fit">
          {(['following', 'all'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`
                px-5 py-2 rounded-lg text-sm font-bold transition-all
                ${activeTab === tab
                  ? 'bg-[#ff5a1f] text-black'
                  : 'text-zinc-500 hover:text-white'
                }
              `}
            >
              {tab === 'following' ? 'Following' : 'All Racing'}
            </button>
          ))}
        </div>
      )}

      {followingEmpty ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-6 py-14 text-center">
          <p className="text-zinc-400 font-semibold mb-2">Your feed is empty</p>
          <p className="text-sm text-zinc-600 mb-6">
            Follow tracks and drivers to see their updates here.
          </p>
          <div className="flex items-center justify-center gap-3">
            <a
              href="/tracks"
              className="text-xs font-bold px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 hover:text-white transition-colors"
            >
              Find Tracks →
            </a>
            <a
              href="/drivers"
              className="text-xs font-bold px-4 py-2 rounded-lg bg-[#ff5a1f] text-black hover:bg-[#ff5a1f]/80 transition-colors"
            >
              Browse Drivers →
            </a>
          </div>
        </div>
      ) : visibleActivities.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-6 py-14 text-center">
          <p className="text-zinc-500 text-sm">No activity yet — race nights coming soon.</p>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {visibleActivities.map(({ activity, isNew }) => (
              <ActivityCard key={activity.id} activity={activity} isNew={isNew} />
            ))}
          </div>

          {activeTab === 'all' && hasMore && (
            <div className="mt-8 text-center">
              <button
                onClick={loadMore}
                disabled={loading}
                className="text-sm font-bold text-zinc-500 hover:text-white border border-zinc-800 hover:border-zinc-600 px-6 py-2.5 rounded-xl transition-all disabled:opacity-50"
              >
                {loading ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
