'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function LoginForm() {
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
      const res = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json() as { error?: string; success?: boolean; redirectTo?: string; tenantId?: string | null }

      if (!res.ok || !data.success) {
        setError(data.error ?? 'Sign in failed. Check your credentials and try again.')
        setPending(false)
        return
      }

      // Set active_tenant_id cookie before redirect so dashboard layout can read it
      if (data.tenantId) {
        document.cookie = `active_tenant_id=${data.tenantId}; path=/; max-age=31536000; samesite=lax`
        console.log('[login] set active_tenant_id cookie:', data.tenantId)
      }

      const redirectTo = data.redirectTo ?? '/'
      console.log('[login] redirecting to:', redirectTo)
      window.location.href = redirectTo
    } catch {
      setError('Network error — please try again.')
      setPending(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4" style={{ background: '#1A1A1A' }}>
      {/* Wordmark */}
      <div className="mb-10 text-center">
        <div className="inline-flex items-center gap-2.5 mb-3">
          <div className="w-10 h-10 rounded flex items-center justify-center" style={{ background: '#E8651A' }}>
            <span className="font-display text-white text-xl leading-none">T4</span>
          </div>
          <div>
            <div className="font-display text-chalk text-3xl leading-none tracking-wide">TURN4</div>
          </div>
        </div>
        <p className="text-xs font-bold tracking-[0.2em] uppercase" style={{ color: '#E8651A' }}>Racing Never Stops</p>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm">
        <div className="rounded-xl overflow-hidden shadow-2xl shadow-black/60" style={{ background: '#2D2D2D', border: '1px solid rgba(232,101,26,0.15)' }}>
          <div className="px-8 pt-7 pb-5 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
            <h1 className="font-display text-chalk text-3xl tracking-wide">SIGN IN</h1>
            <p className="text-xs mt-1" style={{ color: '#E8E0D0', opacity: 0.5 }}>Enter your credentials to access your track.</p>
          </div>

          <form onSubmit={handleSubmit} className="px-8 py-6 space-y-5">
            <div>
              <label htmlFor="email" className="block text-[10px] font-bold uppercase tracking-[0.18em] mb-2" style={{ color: '#E8E0D0', opacity: 0.6 }}>
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@yourtrack.com"
                className="w-full rounded px-4 py-3 text-sm placeholder-dust/30 focus:outline-none transition-shadow"
                style={{
                  background: '#1A1A1A',
                  border: '1px solid rgba(232,101,26,0.2)',
                  color: '#F5F0E8',
                }}
                onFocus={e => e.currentTarget.style.borderColor = '#E8651A'}
                onBlur={e => e.currentTarget.style.borderColor = 'rgba(232,101,26,0.2)'}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="password" className="block text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: '#E8E0D0', opacity: 0.6 }}>
                  Password
                </label>
                <a href="/forgot-password" className="text-xs transition-colors" style={{ color: '#E8651A', opacity: 0.7 }}>
                  Forgot?
                </a>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="••••••••"
                className="w-full rounded px-4 py-3 text-sm placeholder-dust/30 focus:outline-none transition-shadow"
                style={{
                  background: '#1A1A1A',
                  border: '1px solid rgba(232,101,26,0.2)',
                  color: '#F5F0E8',
                }}
                onFocus={e => e.currentTarget.style.borderColor = '#E8651A'}
                onBlur={e => e.currentTarget.style.borderColor = 'rgba(232,101,26,0.2)'}
              />
            </div>

            {error && (
              <div className="flex items-start gap-2.5 rounded px-4 py-3" style={{ background: 'rgba(204,34,34,0.15)', border: '1px solid rgba(204,34,34,0.4)' }}>
                <svg className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: '#CC2222' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
                <p className="text-sm" style={{ color: '#F5F0E8' }}>{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={pending}
              className="w-full rounded py-3 text-sm font-black text-white transition-all hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{ background: '#E8651A' }}
            >
              {pending ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in…
                </>
              ) : (
                'SIGN IN'
              )}
            </button>
          </form>

          <div className="px-8 pb-7 text-center">
            <p className="text-sm" style={{ color: '#E8E0D0', opacity: 0.5 }}>
              Don&apos;t have an account?{' '}
              <Link href="/signup" className="font-bold transition-colors" style={{ color: '#E8651A' }}>
                Get started free
              </Link>
            </p>
          </div>
        </div>

        <p className="text-center text-xs mt-5" style={{ color: '#E8E0D0', opacity: 0.25 }}>
          Dirt oval kart racing
        </p>
      </div>
    </div>
  )
}
