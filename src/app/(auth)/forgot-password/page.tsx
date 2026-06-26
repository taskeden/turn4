'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createResetClient } from '@/lib/supabase/client'

export default function ForgotPasswordPage() {
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const form = e.currentTarget
    const email = (form.elements.namedItem('email') as HTMLInputElement).value.trim()

    if (!email) {
      setError('Please enter your email address.')
      setLoading(false)
      return
    }

    try {
      const supabase = createResetClient()
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })

      if (resetError) {
        setError(resetError.message || 'Could not send the reset email. Please try again.')
        return
      }

      // Always show success — never reveal whether an account exists.
      setSent(true)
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

        {sent ? (
          <div className="space-y-4 text-center">
            <div className="bg-green-900/20 border border-green-700 text-green-300 px-4 py-4 rounded-lg text-sm">
              If an account exists for that email, we&apos;ve sent a link to reset your password. Check your inbox
              (and spam folder).
            </div>
            <Link href="/login" className="inline-block text-sm text-[#ff5a1f] hover:underline">
              ← Back to sign in
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <h1 className="text-xl font-black text-white">Reset your password</h1>
              <p className="text-sm text-zinc-500 mt-1">
                Enter your email and we&apos;ll send you a link to set a new password.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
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

              <button
                type="submit"
                disabled={loading}
                className="w-full font-black py-3 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ background: '#ff5a1f' }}
              >
                {loading ? 'Sending…' : 'SEND RESET LINK'}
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
