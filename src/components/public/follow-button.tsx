'use client'

import { useState, useTransition } from 'react'
import { followTarget, unfollowTarget } from '@/app/actions/follows'

interface FollowButtonProps {
  type: 'driver' | 'track'
  id: string
  userId: string | null
  initialIsFollowing: boolean
  initialCount: number
  compact?: boolean
}

export function FollowButton({
  type,
  id,
  userId,
  initialIsFollowing,
  initialCount,
  compact = false,
}: FollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing)
  const [count, setCount] = useState(initialCount)
  const [isPending, startTransition] = useTransition()

  function handleClick(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()

    if (!userId) {
      const next = typeof window !== 'undefined' ? window.location.pathname : '/'
      window.location.href = `/login?next=${encodeURIComponent(next)}`
      return
    }

    const wasFollowing = isFollowing
    setIsFollowing(!wasFollowing)
    setCount(c => wasFollowing ? Math.max(0, c - 1) : c + 1)

    startTransition(async () => {
      const result = wasFollowing
        ? await unfollowTarget(type, id)
        : await followTarget(type, id)

      if (result.error === 'not_authenticated') {
        const next = typeof window !== 'undefined' ? window.location.pathname : '/'
        window.location.href = `/login?next=${encodeURIComponent(next)}`
        return
      }

      if (result.error) {
        // Revert optimistic update on error
        setIsFollowing(wasFollowing)
        setCount(c => wasFollowing ? c + 1 : Math.max(0, c - 1))
      }
    })
  }

  if (compact) {
    return (
      <button
        onClick={handleClick}
        disabled={isPending}
        className={`
          inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-lg border transition-all
          ${isFollowing
            ? 'border-[#E8651A]/40 bg-[#E8651A]/10 text-[#E8651A]'
            : 'border-zinc-700 bg-transparent text-zinc-400 hover:border-[#E8651A]/40 hover:text-[#E8651A]'
          }
        `}
        aria-label={isFollowing ? 'Unfollow' : 'Follow'}
      >
        {isFollowing ? '✓ Following' : '+ Follow'}
        {count > 0 && <span className="text-zinc-600">{count}</span>}
      </button>
    )
  }

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      className={`
        inline-flex items-center gap-2 text-sm font-bold px-4 py-2 rounded-xl border transition-all
        ${isFollowing
          ? 'border-[#E8651A]/40 bg-[#E8651A]/10 text-[#E8651A] hover:bg-[#E8651A]/5'
          : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-[#E8651A]/40 hover:text-[#E8651A]'
        }
      `}
    >
      {isFollowing ? (
        <>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
          Following
        </>
      ) : (
        <>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Follow
        </>
      )}
      {count > 0 && (
        <span className={`text-xs ${isFollowing ? 'text-[#E8651A]/70' : 'text-zinc-600'}`}>
          {count}
        </span>
      )}
    </button>
  )
}
