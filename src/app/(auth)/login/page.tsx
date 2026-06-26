'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function LoginPage() {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const form = e.currentTarget
    const email = (form.elements.namedItem('email') as HTMLInputElement).value.trim()
    const password = (form.elements.namedItem('password') as HTMLInputElement).value.trim()

    if (!email || !password) {
      setError('Please enter your email and password.')
      setLoading(false)
      return
    }

    try {
      // Authenticate server-side. The route sets the session cookies (httpOnly +
      // secure), resolves role/tenant via the service-role client, and returns
      // the destination path. The browser then performs a single navigation.
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = (await res.json().catch(() => ({}))) as { error?: string; redirectTo?: string }

      if (!res.ok) {
        setError(data.error ?? 'Sign in failed. Please try again.')
        return
      }

      window.location.assign(data.redirectTo ?? '/')
    } catch {
      setError('Network error — check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#1A1A1A] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://boycaubsdmyptpitutkg.supabase.co/storage/v1/object/public/Brand/turn4-logo.png"
              alt="Turn4"
              className="h-14 w-auto"
            />
          </div>
          <p className="text-xs font-bold tracking-[0.2em] uppercase" style={{ color: '#ff5a1f' }}>Racing Never Stops</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {error && (
            <div className="bg-red-900/20 border border-red-500 text-red-400 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="Email address"
            className="w-full bg-zinc-900 border border-zinc-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:border-[#ff5a1f]"
          />

          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="Password"
            className="w-full bg-zinc-900 border border-zinc-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:border-[#ff5a1f]"
          />

          <div className="text-right -mt-1">
            <Link href="/forgot-password" className="text-xs text-zinc-500 hover:text-[#ff5a1f] transition-colors">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full font-black py-3 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: '#ff5a1f' }}
          >
            {loading ? 'Signing in…' : 'SIGN IN'}
          </button>
        </form>

        <div className="mt-6 text-center space-y-2 text-sm text-zinc-500">
          <p>Track owner? <Link href="/onboarding" className="text-[#ff5a1f]">Set up your track →</Link></p>
          <p>Driver? <Link href="/drivers/join" className="text-[#ff5a1f]">Create your profile →</Link></p>
          <p>Admin? <Link href="/admin/login" className="text-[#ff5a1f]">Admin login →</Link></p>
        </div>
      </div>
    </div>
  )
}
