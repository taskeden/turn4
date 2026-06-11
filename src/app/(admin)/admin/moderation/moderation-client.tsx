'use client'

import { useState, useTransition } from 'react'
import { deleteComment } from '@/app/actions/admin-privileged'
import type { CommentRow } from './page'

export function ModerationClient({ comments }: { comments: CommentRow[] }) {
  const [items, setItems] = useState(comments)

  if (items.length === 0) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-12 text-center">
        <p className="text-zinc-500 text-sm">All clear — no comments to moderate</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {items.map((comment) => (
        <CommentCard
          key={comment.id}
          comment={comment}
          onDeleted={() => setItems(prev => prev.filter(c => c.id !== comment.id))}
        />
      ))}
    </div>
  )
}

function CommentCard({
  comment,
  onDeleted,
}: {
  comment: CommentRow
  onDeleted: () => void
}) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const handleDelete = () => {
    setError(null)
    startTransition(async () => {
      const result = await deleteComment(comment.id)
      if (result.error) setError(result.error)
      else onDeleted()
    })
  }

  const date = new Date(comment.created_at).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <p className="text-sm font-semibold text-white">{comment.authorName || 'Unknown'}</p>
            <span className="text-zinc-600">·</span>
            <p className="text-xs text-zinc-500">{comment.authorEmail ?? 'No email'}</p>
            <span className="text-zinc-600">·</span>
            <p className="text-xs text-zinc-600">{date}</p>
          </div>
          <p className="text-sm text-zinc-300 break-words">{comment.body}</p>
          {error && <p className="text-xs text-red-400 mt-2">{error}</p>}
        </div>
        <button
          onClick={handleDelete}
          disabled={isPending}
          className="flex-shrink-0 px-3 py-1.5 bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold rounded hover:bg-red-500/20 transition-colors disabled:opacity-50"
        >
          {isPending ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </div>
  )
}
