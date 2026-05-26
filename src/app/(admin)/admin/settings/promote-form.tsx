'use client'

import { useState, useTransition } from 'react'
import { promoteToSuperAdmin } from '@/app/actions/admin'

export function PromoteSuperAdminForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setStatus(null)
    startTransition(async () => {
      const result = await promoteToSuperAdmin(email.trim())
      if (result.error) {
        setStatus({ type: 'error', msg: result.error })
      } else {
        setStatus({ type: 'success', msg: `${email} is now a super admin.` })
        setEmail('')
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-3 items-start">
      <input
        type="email"
        placeholder="user@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
        required
      />
      <button
        type="submit"
        disabled={isPending}
        className="bg-[#22C55E] hover:bg-[#16a34a] disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold px-4 py-2 rounded-lg text-sm transition-colors flex-shrink-0"
      >
        {isPending ? 'Promoting…' : 'Promote'}
      </button>
      {status && (
        <p className={`text-xs mt-2 ${status.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
          {status.msg}
        </p>
      )}
    </form>
  )
}
