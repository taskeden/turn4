'use client'

import { useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const emailTrimmed = email.trim()
    const passwordTrimmed = password.trim()

    if (!emailTrimmed || !passwordTrimmed) {
      setError('Please enter your email and password.')
      setLoading(false)
      return
    }

    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: emailTrimmed,
        password: passwordTrimmed,
      })

      if (authError) {
        if (authError.message.toLowerCase().includes('email not confirmed')) {
          setError('Please confirm your email before signing in. Check your inbox for a confirmation link.')
        } else if (authError.message.toLowerCase().includes('invalid login credentials') || authError.message.toLowerCase().includes('invalid credentials')) {
          setError('Incorrect email or password. Please try again.')
        } else {
          setError(authError.message || 'Sign in failed. Please try again.')
        }
        return
      }

      if (!data.user) {
        setError('Sign in failed. Please try again.')
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single()

      if (profile?.role === 'track_admin' || profile?.role === 'staff') {
        const { data: membership } = await supabase
          .from('tenant_memberships')
          .select('tenant_id')
          .eq('profile_id', data.user.id)
          .maybeSingle()

        if (membership?.tenant_id) {
          document.cookie = `active_tenant_id=${membership.tenant_id}; path=/; max-age=31536000; SameSite=Lax`
        }
        window.location.assign('/dashboard')
        return
      }

      if (profile?.role === 'super_admin' || profile?.role === 'admin') {
        window.location.assign('/admin')
        return
      }

      if (profile?.role === 'driver') {
        window.location.assign('/my-profile')
        return
      }

      // No role — check for any membership as fallback
      const { data: membership } = await supabase
        .from('tenant_memberships')
        .select('tenant_id')
        .eq('profile_id', data.user.id)
        .maybeSingle()

      if (membership?.tenant_id) {
        document.cookie = `active_tenant_id=${membership.tenant_id}; path=/; max-age=31536000; SameSite=Lax`
        window.location.assign('/dashboard')
        return
      }

      window.location.assign('/')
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
          <p className="text-xs font-bold tracking-[0.2em] uppercase" style={{ color: '#E8651A' }}>Racing Never Stops</p>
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
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            placeholder="Email address"
            className="w-full bg-zinc-900 border border-zinc-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:border-[#E8651A]"
          />

          <input
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            placeholder="Password"
            className="w-full bg-zinc-900 border border-zinc-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:border-[#E8651A]"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full font-black py-3 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: '#E8651A' }}
          >
            {loading ? 'Signing in…' : 'SIGN IN'}
          </button>
        </form>

        <div className="mt-6 text-center space-y-2 text-sm text-zinc-500">
          <p>Track owner? <a href="/onboarding" className="text-[#E8651A]">Set up your track →</a></p>
          <p>Driver? <a href="/drivers/join" className="text-[#E8651A]">Create your profile →</a></p>
          <p>Admin? <a href="/admin/login" className="text-[#E8651A]">Admin login →</a></p>
        </div>
      </div>
    </div>
  )
}
