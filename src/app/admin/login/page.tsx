'use client'

import { useState } from 'react'

export default function AdminLoginPage() {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true)
    setError(null)

    const form = e.currentTarget
    const email = (form.elements.namedItem('email') as HTMLInputElement).value
    const password = (form.elements.namedItem('password') as HTMLInputElement).value

    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json() as { error?: string }

      if (!res.ok) {
        setError(data.error ?? 'Sign in failed.')
        return
      }

      window.location.assign('/admin')
    } catch {
      setError('Network error — please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center px-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="https://boycaubsdmyptpitutkg.supabase.co/storage/v1/object/public/Brand/turn4-logo.png"
        alt="Turn4"
        className="h-12 w-auto mb-4"
      />
      <p className="text-gray-600 text-xs tracking-[0.2em] uppercase mb-14">Turn4 Admin</p>

      <div className="w-full max-w-xs">
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="Email"
            className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-3 text-sm text-white placeholder-gray-700 focus:outline-none focus:border-green-700 transition-colors"
          />
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="Password"
            className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-3 text-sm text-white placeholder-gray-700 focus:outline-none focus:border-green-700 transition-colors"
          />

          {error && (
            <p className="text-red-400 text-sm pt-1">{error}</p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full bg-green-700 hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg text-sm transition-colors mt-1"
          >
            {pending ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}
