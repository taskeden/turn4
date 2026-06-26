'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createResetClient } from '@/lib/supabase/client'

export default function ResetPasswordPage() {
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  // Establish the recovery session from whatever the email link delivered. We
  // support three link shapes so the flow works on ANY device/browser — including
  // requesting on a laptop and opening the email on a phone:
  //   1. ?token_hash=...&type=recovery  → verifyOtp (device-independent, preferred)
  //   2. ?code=...                      → exchangeCodeForSession (same-browser PKCE)
  //   3. #access_token=...              → handled automatically by detectSessionInUrl
  useEffect(() => {
    const supabase = createResetClient()
    let cancelled = false

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!cancelled && (event === 'PASSWORD_RECOVERY' || session)) setReady(true)
    })

    async function init() {
      const url = new URL(window.location.href)

      // Surface an error Supabase passed back (expired / already-used link).
      const errDesc =
        url.searchParams.get('error_description') ??
        new URLSearchParams(url.hash.replace(/^#/, '')).get('error_description')
      if (errDesc) {
        if (!cancelled) setError(decodeURIComponent(errDesc.replace(/\+/g, ' ')))
        return
      }

      const tokenHash = url.searchParams.get('token_hash')
      const type = url.searchParams.get('type')
      const code = url.searchParams.get('code')

      try {
        if (tokenHash && type) {
          const { error: e } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type as 'recovery',
          })
          if (e) throw e
          if (!cancelled) setReady(true)
          return
        }

        if (code) {
          const { error: e } = await supabase.auth.exchangeCodeForSession(code)
          if (e) throw e
          if (!cancelled) setReady(true)
          return
        }

        // Hash-token (implicit) links resolve via detectSessionInUrl; poll once.
        const { data } = await supabase.auth.getSession()
        if (!cancelled && data.session) setReady(true)
      } catch {
        if (!cancelled) {
          setError(
            'This reset link is invalid, expired, or already used. Request a new one below.'
          )
        }
      }
    }

    init()

    return () => {
      cancelled = true
      sub.subscription.unsubscribe()
    }
  }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const form = e.currentTarget
    const password = (form.elements.namedItem('password') as HTMLInputElement).value
    const confirm = (form.elements.namedItem('confirm') as HTMLInputElement).value

    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      setLoading(false)
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      setLoading(false)
      return
    }

    try {
      const supabase = createResetClient()
      const { error: updateError } = await supabase.auth.updateUser({ password })

      if (updateError) {
        setError(updateError.message || 'Could not update your password. The link may have expired.')
        return
      }

      setDone(true)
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

        {done ? (
          <div className="space-y-4 text-center">
            <div className="bg-green-900/20 border border-green-700 text-green-300 px-4 py-4 rounded-lg text-sm">
              Your password has been updated. You can now sign in with your new password.
            </div>
            <Link
              href="/login"
              className="inline-block w-full font-black py-3 rounded-lg text-white"
              style={{ background: '#ff5a1f' }}
            >
              GO TO SIGN IN
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <h1 className="text-xl font-black text-white">Set a new password</h1>
              <p className="text-sm text-zinc-500 mt-1">Choose a new password for your account.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-red-900/20 border border-red-500 text-red-400 px-4 py-3 rounded-lg text-sm space-y-2">
                  <p>{error}</p>
                  {!ready && (
                    <Link href="/forgot-password" className="inline-block font-bold underline text-red-300 hover:text-red-200">
                      Request a new reset link →
                    </Link>
                  )}
                </div>
              )}

              {!ready && !error && (
                <div className="bg-zinc-900 border border-zinc-700 text-zinc-400 px-4 py-3 rounded-lg text-sm">
                  Verifying your reset link…
                </div>
              )}

              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                placeholder="New password"
                className="w-full bg-zinc-900 border border-zinc-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:border-[#ff5a1f]"
              />

              <input
                name="confirm"
                type="password"
                autoComplete="new-password"
                required
                placeholder="Confirm new password"
                className="w-full bg-zinc-900 border border-zinc-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:border-[#ff5a1f]"
              />

              <button
                type="submit"
                disabled={loading || !ready}
                className="w-full font-black py-3 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ background: '#ff5a1f' }}
              >
                {loading ? 'Updating…' : 'UPDATE PASSWORD'}
              </button>
            </form>

            <div className="mt-6 text-center text-sm text-zinc-500">
              <Link href="/login" className="text-[#ff5a1f] hover:underline">← Back to sign in</Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
