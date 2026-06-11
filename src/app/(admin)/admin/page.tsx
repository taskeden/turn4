import { createAdminClient, createClient } from '@/lib/supabase/server'
import { RecentTracksSection, type RecentTrackItem } from './recent-tracks-section'
import { RecentUsersSection, type RecentUserItem } from './recent-users-section'
import Link from 'next/link'

// ─── Needs Attention Card ─────────────────────────────────────────────────────

function NeedsAttentionCard({
  title,
  count,
  href,
  description,
}: {
  title: string
  count: number
  href: string
  description: string
}) {
  if (count === 0) return null
  return (
    <Link
      href={href}
      className="flex items-start gap-4 bg-zinc-900 border-l-4 border-[#E8651A] border-t border-r border-b border-zinc-800 rounded-r-xl p-4 hover:bg-zinc-800/60 transition-colors group"
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-white group-hover:text-[#E8651A] transition-colors">{title}</p>
        <p className="text-xs text-zinc-500 mt-0.5">{description}</p>
      </div>
      <span className="flex-shrink-0 text-xl font-black tabular-nums text-[#E8651A]">{count}</span>
    </Link>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminOverviewPage() {
  const admin = createAdminClient()
  const client = await createClient()
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

  const [
    { data: { user: currentUser } },
    { count: tracksCount },
    { count: driversCount },
    { count: racesCount },
    { count: resultsCount },
    { count: newTracksMonth },
    { count: newUsersMonth },
    { count: newEventsMonth },
    { data: recentEvents },
    { data: recentUserProfiles },
    { data: recentTracks },
    // Needs Attention
    { count: pendingClaimsCount },
    { data: stuckEventsData },
    { data: failedImportsData },
    { count: unofficialResultsCount },
    { count: pendingCommentsCount },
  ] = await Promise.all([
    client.auth.getUser(),
    admin.from('tenants').select('*', { count: 'exact', head: true }).eq('is_active', true),
    admin.from('drivers').select('*', { count: 'exact', head: true }).eq('is_active', true),
    admin.from('events').select('*', { count: 'exact', head: true }).eq('status', 'complete'),
    admin.from('results').select('*', { count: 'exact', head: true }),
    admin.from('tenants').select('*', { count: 'exact', head: true }).gte('created_at', thirtyDaysAgo),
    admin.from('profiles').select('*', { count: 'exact', head: true }).gte('created_at', thirtyDaysAgo),
    admin.from('events').select('*', { count: 'exact', head: true }).gte('created_at', thirtyDaysAgo),
    admin
      .from('events')
      .select('id, name, event_date, status, tenant_id, tenants(name, slug, primary_color)')
      .eq('status', 'complete')
      .order('event_date', { ascending: false })
      .limit(5),
    admin
      .from('profiles')
      .select('id, first_name, last_name, email, role, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    admin
      .from('tenants')
      .select('id, name, slug, city, state, primary_color, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    // Needs Attention queries
    admin.from('profile_claims').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    admin.from('events').select('id, name, event_date, tenant_id').eq('status', 'scheduled').lt('event_date', new Date().toISOString()).limit(10),
    admin.from('import_jobs').select('id, tenant_id, filename, status').in('status', ['failed', 'previewed']).order('created_at', { ascending: false }).limit(5),
    admin.from('results').select('*', { count: 'exact', head: true }).eq('is_official', false),
    admin.from('comments').select('*', { count: 'exact', head: true }).is('deleted_at', null),
  ])

  type EventWithTenant = {
    id: string; name: string; event_date: string | null; tenant_id: string
    tenants: { name: string; slug: string; primary_color: string | null } | null
  }
  const events = (recentEvents ?? []) as unknown as EventWithTenant[]

  const recentTrackItems: RecentTrackItem[] = (recentTracks ?? []).map(t => ({
    id: t.id as string,
    name: t.name as string,
    slug: t.slug as string,
    primaryColor: (t.primary_color as string | null) ?? null,
    city: (t.city as string | null) ?? null,
    state: (t.state as string | null) ?? null,
  }))

  const recentUserItems: RecentUserItem[] = (recentUserProfiles ?? []).map(p => ({
    id: p.id as string,
    firstName: p.first_name as string | null,
    lastName: p.last_name as string | null,
    email: p.email as string | null,
    role: p.role as string,
    createdAt: p.created_at as string,
  }))

  const needsAttentionCount = [
    pendingClaimsCount ?? 0,
    stuckEventsData?.length ?? 0,
    failedImportsData?.length ?? 0,
    unofficialResultsCount ?? 0,
  ].filter(n => n > 0).length

  return (
    <div className="p-8 max-w-7xl space-y-8">
      {/* Header */}
      <div>
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
        <h1 className="text-3xl font-black text-white tracking-tight">Platform Overview</h1>
        <p className="text-zinc-500 text-sm mt-1">Full control of the Turn4 network</p>
      </div>

      {/* ── Needs Attention ── */}
      {needsAttentionCount > 0 && (
        <div>
          <h2 className="text-xs font-bold text-[#E8651A] uppercase tracking-widest mb-3">
            Needs Attention ({needsAttentionCount})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <NeedsAttentionCard
              title="Pending Claims"
              count={pendingClaimsCount ?? 0}
              href="/admin/claims"
              description="Driver profile claims awaiting review"
            />
            <NeedsAttentionCard
              title="Stuck Events"
              count={stuckEventsData?.length ?? 0}
              href="/admin/results"
              description="Scheduled nights whose date has passed"
            />
            <NeedsAttentionCard
              title="Failed Imports"
              count={failedImportsData?.length ?? 0}
              href="/admin/imports"
              description="Import jobs that failed or were never committed"
            />
            <NeedsAttentionCard
              title="Unofficial Results"
              count={unofficialResultsCount ?? 0}
              href="/admin/results"
              description="Results not yet marked official"
            />
          </div>
        </div>
      )}

      {/* Primary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Tracks', value: tracksCount ?? 0, href: '/admin/tracks' },
          { label: 'Total Drivers', value: driversCount ?? 0, href: '/admin/drivers' },
          { label: 'Race Nights Run', value: racesCount ?? 0, href: '/admin/results' },
          { label: 'Total Results', value: resultsCount ?? 0, href: '/admin/results' },
        ].map((s) => (
          <a
            key={s.label}
            href={s.href}
            className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 hover:border-zinc-600 transition-colors group"
          >
            <p className="text-4xl font-black text-[#E8651A] tabular-nums mb-2 group-hover:scale-105 transition-transform origin-left">
              {s.value.toLocaleString()}
            </p>
            <p className="text-zinc-400 text-sm">{s.label}</p>
          </a>
        ))}
      </div>

      {/* Growth — this month */}
      <div>
        <h2 className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-3">This Month</h2>
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'New Tracks', value: newTracksMonth ?? 0 },
            { label: 'New Users', value: newUsersMonth ?? 0 },
            { label: 'New Events', value: newEventsMonth ?? 0 },
          ].map((s) => (
            <div key={s.label} className="bg-[#111111] border border-zinc-800 rounded-xl p-5 flex items-center justify-between">
              <p className="text-zinc-500 text-sm">{s.label}</p>
              <p className="text-2xl font-black text-white tabular-nums">{s.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-3">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <a href="/onboarding" className="bg-[#E8651A] hover:brightness-110 text-black font-bold px-5 py-2.5 rounded-lg text-sm transition-all">
            + Onboard New Track
          </a>
          <a href="/admin/announcements" className="bg-zinc-800 hover:bg-zinc-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition-colors">
            Send Announcement
          </a>
          <a href="/admin/users" className="bg-zinc-800 hover:bg-zinc-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition-colors">
            Manage Users
          </a>
          <a href="/admin/results" className="bg-zinc-800 hover:bg-zinc-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition-colors">
            View All Results
          </a>
          <a href="/admin/claims" className="bg-zinc-800 hover:bg-zinc-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition-colors">
            Review Claims
          </a>
          <a href="/admin/drivers/merge" className="bg-zinc-800 hover:bg-zinc-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition-colors">
            Merge Drivers
          </a>
        </div>
      </div>

      {/* Activity feed — 3 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Recent completed events */}
        <div>
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Last Race Nights</h2>
          <div className="space-y-2">
            {events.length === 0 && (
              <p className="text-zinc-700 text-sm py-4 text-center border border-zinc-800 rounded-lg">No completed events yet</p>
            )}
            {events.map((ev) => (
              <div key={ev.id} className="bg-zinc-900 border border-zinc-800 rounded-lg p-3.5">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: ev.tenants?.primary_color ?? '#E8651A' }} />
                  <p className="text-xs text-zinc-500 truncate">{ev.tenants?.name ?? 'Unknown track'}</p>
                </div>
                <p className="text-sm font-semibold text-white">{ev.name}</p>
                {ev.event_date && (
                  <p className="text-xs text-zinc-600 mt-0.5">
                    {new Date(ev.event_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Recent users (hover to reveal delete) */}
        <div>
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">New Users</h2>
          <RecentUsersSection users={recentUserItems} currentUserId={currentUser?.id ?? ''} />
        </div>

        {/* Recent tracks (hover to reveal delete) */}
        <div>
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">New Tracks</h2>
          <RecentTracksSection tracks={recentTrackItems} />
        </div>

      </div>

      {/* Comment moderation note */}
      {(pendingCommentsCount ?? 0) > 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-white">
              {(pendingCommentsCount ?? 0).toLocaleString()} active comment{(pendingCommentsCount ?? 0) !== 1 ? 's' : ''} in the network
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">Review for moderation if any are flagged</p>
          </div>
          <a href="/admin/moderation" className="text-xs font-bold text-[#E8651A] hover:underline flex-shrink-0">
            Review →
          </a>
        </div>
      )}
    </div>
  )
}
