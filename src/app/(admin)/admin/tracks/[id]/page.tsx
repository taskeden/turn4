import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { formatDateShort } from '@/lib/utils'
import { TrackEditForm } from './track-edit-form'
import { TrackMembersSection } from './track-members-section'

// ─── Types ────────────────────────────────────────────────────────────────────

type TrackDetail = {
  id: string
  name: string
  slug: string
  city: string | null
  state: string | null
  is_active: boolean | null
  primary_color: string | null
  logo_url: string | null
  website: string | null
  phone: string | null
  email: string | null
  surface: string | null
  created_at: string
  plan: string | null
  settings: unknown
  description: string | null
}

type EventRow = {
  id: string
  name: string
  event_date: string | null
  status: string
}

type DriverHistoryRow = {
  driver_id: string
  events_started: number | null
  wins: number | null
  drivers: { first_name: string; last_name: string } | null
}

export type MemberRow = {
  profile_id: string
  role: string
  status: string | null
  email: string | null
  name: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    completed: 'text-[#ff5a1f] bg-[#ff5a1f]/10 border-[#ff5a1f]/20',
    scheduled: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
    cancelled: 'text-red-400 bg-red-400/10 border-red-400/20',
    in_progress: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  }
  const style = styles[status] ?? 'text-zinc-400 bg-zinc-800 border-zinc-700'
  const label = status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  return (
    <span className={`inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${style}`}>
      {label}
    </span>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function TrackDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const admin = createAdminClient()

  const { data: track } = await admin
    .from('tenants')
    .select('id, name, slug, city, state, is_active, primary_color, logo_url, website, phone, email, surface, created_at, plan, settings, description')
    .eq('id', id)
    .single()

  if (!track) notFound()

  const typedTrack = track as unknown as TrackDetail

  const [
    { data: rawEvents },
    { data: rawDriverHistory },
    { count: resultsCount },
    { data: rawMemberships },
  ] = await Promise.all([
    admin
      .from('events')
      .select('id, name, event_date, status')
      .eq('tenant_id', id)
      .order('event_date', { ascending: false })
      .limit(20),
    admin
      .from('driver_track_history')
      .select('driver_id, events_started, wins, drivers(first_name, last_name)')
      .eq('tenant_id', id)
      .order('events_started', { ascending: false })
      .limit(50),
    admin.from('results').select('*', { count: 'exact', head: true }).eq('tenant_id', id),
    admin
      .from('tenant_memberships')
      .select('profile_id, role, status')
      .eq('tenant_id', id),
  ])

  const events = (rawEvents ?? []) as EventRow[]
  const driverHistory = (rawDriverHistory ?? []) as unknown as DriverHistoryRow[]

  // Enrich memberships with profile data
  const memberProfileIds = (rawMemberships ?? []).map(m => m.profile_id as string)
  let profileMap: Map<string, { email: string | null; name: string }> = new Map()
  if (memberProfileIds.length > 0) {
    const { data: profileData } = await admin
      .from('profiles')
      .select('id, email, first_name, last_name')
      .in('id', memberProfileIds)
    profileMap = new Map((profileData ?? []).map(p => [
      p.id as string,
      {
        email: p.email as string | null,
        name: [p.first_name, p.last_name].filter(Boolean).join(' ') || '',
      },
    ]))
  }

  const members: MemberRow[] = (rawMemberships ?? []).map(m => ({
    profile_id: m.profile_id as string,
    role: m.role as string,
    status: m.status as string | null,
    email: profileMap.get(m.profile_id as string)?.email ?? null,
    name: profileMap.get(m.profile_id as string)?.name ?? '',
  }))

  const accentColor = typedTrack.primary_color ?? '#ff5a1f'
  const location = [typedTrack.city, typedTrack.state].filter(Boolean).join(', ')

  return (
    <div className="p-8 max-w-6xl space-y-8">

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-zinc-600">
        <Link href="/admin" className="hover:text-zinc-400 transition-colors">Admin</Link>
        <span>›</span>
        <Link href="/admin/tracks" className="hover:text-zinc-400 transition-colors">Tracks</Link>
        <span>›</span>
        <span className="text-zinc-400">{typedTrack.name}</span>
      </nav>

      {/* Track header */}
      <div className="flex items-start justify-between gap-6">
        <div className="flex items-start gap-4">
          <div
            className="w-4 h-4 rounded-full flex-shrink-0 mt-1.5"
            style={{ backgroundColor: accentColor }}
          />
          <div>
            <h1 className="text-3xl font-black text-white tracking-tight">{typedTrack.name}</h1>
            {location && <p className="text-zinc-500 text-sm mt-1">{location}</p>}
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              {typedTrack.is_active ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ff5a1f] bg-[#ff5a1f]/10 border border-[#ff5a1f]/20 px-2 py-0.5 rounded">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ff5a1f]" />
                  Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-500 bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded">
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
                  Inactive
                </span>
              )}
              {typedTrack.plan && (
                <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border text-amber-400 bg-amber-400/10 border-amber-400/20">
                  {typedTrack.plan}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0 mt-1">
          <Link
            href={`/${typedTrack.slug}`}
            className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
          >
            View Site →
          </Link>
          <Link
            href="/admin/tracks"
            className="text-xs font-semibold text-zinc-500 hover:text-white transition-colors"
          >
            ← All Tracks
          </Link>
        </div>
      </div>

      {/* Stat row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-2">Drivers</p>
          <p className="text-3xl font-black text-white tabular-nums">{driverHistory.length.toLocaleString()}</p>
          <p className="text-xs text-zinc-600 mt-1">on driver history</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-2">Events</p>
          <p className="text-3xl font-black text-white tabular-nums">{events.length.toLocaleString()}</p>
          <p className="text-xs text-zinc-600 mt-1">recent race nights</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-2">Results</p>
          <p className="text-3xl font-black text-white tabular-nums">{(resultsCount ?? 0).toLocaleString()}</p>
          <p className="text-xs text-zinc-600 mt-1">total result entries</p>
        </div>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Track Info */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-800">
            <h2 className="text-sm font-bold text-white">Track Info</h2>
          </div>
          <div className="divide-y divide-zinc-800/60">
            {[
              { label: 'Name', value: typedTrack.name },
              { label: 'Slug', value: typedTrack.slug },
              { label: 'City', value: typedTrack.city },
              { label: 'State', value: typedTrack.state },
              { label: 'Surface', value: typedTrack.surface },
              { label: 'Plan', value: typedTrack.plan },
              { label: 'Website', value: typedTrack.website },
              { label: 'Email', value: typedTrack.email },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between px-6 py-3 gap-4">
                <span className="text-xs font-bold text-zinc-600 uppercase tracking-wider flex-shrink-0 w-20">{label}</span>
                <span className="text-sm text-zinc-300 text-right break-all">
                  {value ?? <span className="text-zinc-600">—</span>}
                </span>
              </div>
            ))}
            <div className="flex items-start justify-between px-6 py-3 gap-4">
              <span className="text-xs font-bold text-zinc-600 uppercase tracking-wider flex-shrink-0 w-20">Color</span>
              <div className="flex items-center gap-2">
                <span
                  className="w-4 h-4 rounded-full border border-zinc-700 flex-shrink-0"
                  style={{ backgroundColor: accentColor }}
                />
                <span className="text-sm text-zinc-300 font-mono">{accentColor}</span>
              </div>
            </div>
            <div className="flex items-start justify-between px-6 py-3 gap-4">
              <span className="text-xs font-bold text-zinc-600 uppercase tracking-wider flex-shrink-0 w-20">Status</span>
              <span className="text-sm">
                {typedTrack.is_active ? (
                  <span className="text-[#ff5a1f] font-semibold">Active</span>
                ) : (
                  <span className="text-zinc-500 font-semibold">Inactive</span>
                )}
              </span>
            </div>
            <div className="flex items-start justify-between px-6 py-3 gap-4">
              <span className="text-xs font-bold text-zinc-600 uppercase tracking-wider flex-shrink-0 w-20">Joined</span>
              <span className="text-sm text-zinc-300">{formatDateShort(typedTrack.created_at)}</span>
            </div>
          </div>
        </div>

        {/* Events */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Recent Events</h2>
            <span className="text-xs text-zinc-600">{events.length} shown</span>
          </div>
          {events.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-zinc-500 text-sm">No events yet</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Event</th>
                  <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Date</th>
                  <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {events.map((event) => (
                  <tr key={event.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-3">
                      <p className="text-sm text-zinc-300 truncate max-w-[180px]">{event.name}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-zinc-500">{event.event_date ? formatDateShort(event.event_date) : '—'}</p>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <StatusBadge status={event.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>

      {/* Drivers */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Drivers</h2>
          <span className="text-xs text-zinc-600">{driverHistory.length} drivers on record</span>
        </div>
        {driverHistory.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-zinc-500 text-sm">No driver history recorded yet</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Driver</th>
                <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Starts</th>
                <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Wins</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {driverHistory.map((row) => {
                const driverName = row.drivers
                  ? [row.drivers.first_name, row.drivers.last_name].filter(Boolean).join(' ')
                  : row.driver_id
                return (
                  <tr key={row.driver_id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-3">
                      <p className="text-sm text-zinc-300">{driverName}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-sm font-bold text-white tabular-nums">
                        {row.events_started ?? 0}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <span className={`text-sm font-bold tabular-nums ${(row.wins ?? 0) > 0 ? 'text-[#ff5a1f]' : 'text-zinc-600'}`}>
                        {row.wins ?? 0}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Edit Form */}
      <TrackEditForm track={typedTrack} tenantId={id} />

      {/* Track Members */}
      <TrackMembersSection tenantId={id} members={members} />

      {/* Footer nav */}
      <div className="flex items-center gap-4 pt-2">
        <Link
          href="/admin/tracks"
          className="inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-white transition-colors"
        >
          ← Back to Tracks
        </Link>
        <span className="text-zinc-800">·</span>
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-white transition-colors"
        >
          Admin Overview
        </Link>
      </div>

    </div>
  )
}
