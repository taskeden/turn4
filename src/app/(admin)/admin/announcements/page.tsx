import { createAdminClient, createClient } from '@/lib/supabase/server'
import { AnnouncementForm } from './announcement-form'

interface AnnouncementSender {
  first_name: string | null
  last_name: string | null
  email: string | null
}

interface Announcement {
  id: string
  title: string
  message: string
  audience: string
  created_at: string
  profiles: AnnouncementSender | null
}

const AUDIENCE_BADGE: Record<string, string> = {
  all: 'text-green-400 bg-green-400/10 border-green-400/20',
  track_admins: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  drivers: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
}

const AUDIENCE_LABEL: Record<string, string> = {
  all: 'All Users',
  track_admins: 'All Track Admins',
  drivers: 'All Drivers',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

const MIGRATION_SQL = `CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  audience text NOT NULL DEFAULT 'all',
  sent_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);`

export default async function AnnouncementsPage() {
  const admin = createAdminClient()
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  let announcements: Announcement[] = []
  let tablesMissing = false

  try {
    const { data, error } = await admin
      .from('announcements')
      .select('id, title, message, audience, created_at, profiles(first_name, last_name, email)')
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) {
      if ((error as { code?: string }).code === '42P01') {
        tablesMissing = true
      }
    } else {
      announcements = (data ?? []) as unknown as Announcement[]
    }
  } catch {
    tablesMissing = true
  }

  return (
    <div className="p-8 max-w-4xl space-y-8">
      {/* Header */}
      <div>
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
        <h1 className="text-3xl font-black text-white tracking-tight">Announcements</h1>
        <p className="text-zinc-500 text-sm mt-1">Broadcast messages to your network.</p>
      </div>

      {/* Section A — Compose */}
      <AnnouncementForm userId={user?.id ?? ''} />

      {/* Section C — Migration note */}
      {tablesMissing && (
        <div className="bg-amber-400/5 border border-amber-400/20 rounded-xl p-6 space-y-3">
          <span className="inline-block text-[10px] font-black tracking-wider uppercase text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2 py-0.5 rounded">
            Migration Required
          </span>
          <p className="text-sm text-zinc-400">
            The{' '}
            <code className="text-zinc-300 bg-zinc-800 px-1.5 py-0.5 rounded text-[11px] font-mono">
              announcements
            </code>{' '}
            table does not exist yet. Run the following SQL in Supabase to create it:
          </p>
          <pre className="bg-[#111111] border border-zinc-800 rounded-lg p-4 text-[12px] font-mono text-zinc-300 overflow-x-auto whitespace-pre">
            {MIGRATION_SQL}
          </pre>
        </div>
      )}

      {/* Section B — History */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white">
            Announcement History
            {announcements.length > 0 && (
              <span className="ml-2 text-sm font-normal text-zinc-500">
                ({announcements.length})
              </span>
            )}
          </h2>
        </div>

        {announcements.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-6 py-16 text-center">
            <p className="text-zinc-500 text-sm">No announcements sent yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {announcements.map((a) => {
              const badgeClass = AUDIENCE_BADGE[a.audience] ?? AUDIENCE_BADGE.all
              const audienceLabel = AUDIENCE_LABEL[a.audience] ?? a.audience
              const senderName = a.profiles?.first_name
                ? `${a.profiles.first_name} ${a.profiles.last_name ?? ''}`.trim()
                : (a.profiles?.email ?? 'Unknown')
              const preview =
                a.message.length > 100
                  ? a.message.slice(0, 100) + '…'
                  : a.message

              return (
                <div
                  key={a.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-2 hover:border-zinc-700 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-bold text-white">{a.title}</p>
                    <span
                      className={`flex-shrink-0 inline-flex text-[10px] font-black tracking-wider uppercase px-2 py-0.5 rounded border ${badgeClass}`}
                    >
                      {audienceLabel}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-400">{preview}</p>
                  <div className="flex items-center gap-3 pt-1">
                    <span className="text-xs text-zinc-600">{senderName}</span>
                    <span className="text-zinc-800 text-xs">·</span>
                    <span className="text-xs text-zinc-600">{formatDate(a.created_at)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
