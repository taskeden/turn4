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

    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password })

    if (authError || !data.user) {
      setError(authError?.message || 'Login failed')
      setLoading(false)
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
      window.location.href = '/dashboard'
      return
    }

    if (profile?.role === 'super_admin' || profile?.role === 'admin') {
      window.location.href = '/admin'
      return
    }

    if (profile?.role === 'driver') {
      window.location.href = '/my-profile'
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
      window.location.href = '/dashboard'
      return
    }

    window.location.href = '/'
  }

  return (
    <div className="min-h-screen bg-[#1A1A1A] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2.5 mb-3">
            <div className="w-10 h-10 rounded flex items-center justify-center" style={{ background: '#E8651A' }}>
              <span className="text-white font-black text-xl leading-none">T4</span>
            </div>
            <span className="text-white font-black text-3xl tracking-wide">TURN4</span>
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
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            placeholder="Email address"
            className="w-full bg-zinc-900 border border-zinc-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:border-[#E8651A]"
          />

          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            placeholder="Password"
            className="w-full bg-zinc-900 border border-zinc-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:border-[#E8651A]"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full font-black py-3 rounded-lg text-white disabled:opacity-50"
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
