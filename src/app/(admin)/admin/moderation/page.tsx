import { createAdminClient } from '@/lib/supabase/server'
import { ModerationClient } from './moderation-client'

export type CommentRow = {
  id: string
  body: string
  created_at: string
  user_id: string
  activity_event_id: string
  authorEmail: string | null
  authorName: string
}

export default async function AdminModerationPage() {
  const admin = createAdminClient()

  const { data: rawComments } = await admin
    .from('comments')
    .select('id, body, created_at, user_id, deleted_at, activity_event_id')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(100)

  if (!rawComments?.length) {
    return (
      <div className="p-8 max-w-5xl">
        <div className="mb-6">
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
          <h1 className="text-3xl font-black text-white tracking-tight">Comment Moderation</h1>
          <p className="text-zinc-500 text-sm mt-1">Review and remove inappropriate comments</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-12 text-center">
          <p className="text-zinc-500 text-sm font-medium">No active comments</p>
          <p className="text-zinc-600 text-xs mt-1">Comments will appear here as users engage with activity events</p>
        </div>
      </div>
    )
  }

  const userIds = [...new Set(rawComments.map(c => c.user_id as string).filter(Boolean))]
  let profileMap: Map<string, { email: string | null; name: string }> = new Map()

  if (userIds.length > 0) {
    const { data: profiles } = await admin
      .from('profiles')
      .select('id, email, first_name, last_name')
      .in('id', userIds)

    profileMap = new Map((profiles ?? []).map(p => [
      p.id as string,
      {
        email: p.email as string | null,
        name: [p.first_name, p.last_name].filter(Boolean).join(' ') || '',
      },
    ]))
  }

  const comments: CommentRow[] = rawComments.map(c => {
    const profile = profileMap.get(c.user_id as string)
    return {
      id: c.id as string,
      body: c.body as string,
      created_at: c.created_at as string,
      user_id: c.user_id as string,
      activity_event_id: c.activity_event_id as string,
      authorEmail: profile?.email ?? null,
      authorName: profile?.name ?? 'Unknown',
    }
  })

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-6">
        <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
        <h1 className="text-3xl font-black text-white tracking-tight">Comment Moderation</h1>
        <p className="text-zinc-500 text-sm mt-1">{comments.length} active comment{comments.length !== 1 ? 's' : ''}</p>
      </div>
      <ModerationClient comments={comments} />
    </div>
  )
}
