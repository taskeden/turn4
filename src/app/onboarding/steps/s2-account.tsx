'use client'

import { useState } from 'react'
import type { AccountData } from '../wizard'

interface Props {
  data: AccountData
  onChange: (data: AccountData) => void
  onSubmit: () => Promise<{ error?: string }>
  onBack: () => void
  accentColor: string
}

const inputCls = "w-full bg-zinc-900/80 border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/20"
const labelCls = "block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wide"

export function S2Account({ data, onChange, onSubmit, onBack, accentColor }: Props) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    if (!data.firstName.trim()) { setError('First name required'); return }
    if (!data.lastName.trim()) { setError('Last name required'); return }
    if (!data.email.trim() || !data.email.includes('@')) { setError('Valid email required'); return }
    if (data.password.length < 8) { setError('Password must be at least 8 characters'); return }
    if (data.password !== data.confirmPassword) { setError('Passwords do not match'); return }
    setPending(true)
    setError(null)
    const result = await onSubmit()
    setPending(false)
    if (result.error) setError(result.error)
  }

  return (
    <div className="flex items-start justify-center min-h-screen p-6 pt-16">
      <div className="w-full max-w-lg">
        <button onClick={onBack} className="text-zinc-500 hover:text-zinc-300 text-sm mb-6 flex items-center gap-1">
          ← Back
        </button>

        <h2 className="text-2xl font-black text-white mb-1">Create your account</h2>
        <p className="text-zinc-500 text-sm mb-8">
          You&apos;ll use this to manage your track. Your account is created at the end — nothing is saved until you click <strong className="text-zinc-300">Launch My Track</strong>.
        </p>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>First Name</label>
              <input
                type="text"
                value={data.firstName}
                onChange={e => onChange({ ...data, firstName: e.target.value })}
                placeholder="Jane"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Last Name</label>
              <input
                type="text"
                value={data.lastName}
                onChange={e => onChange({ ...data, lastName: e.target.value })}
                placeholder="Smith"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Email</label>
            <input
              type="email"
              value={data.email}
              onChange={e => onChange({ ...data, email: e.target.value })}
              placeholder="jane@mytrack.com"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Password</label>
            <input
              type="password"
              value={data.password}
              onChange={e => onChange({ ...data, password: e.target.value })}
              placeholder="At least 8 characters"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Confirm Password</label>
            <input
              type="password"
              value={data.confirmPassword}
              onChange={e => onChange({ ...data, confirmPassword: e.target.value })}
              placeholder="Repeat password"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Phone <span className="text-zinc-600 normal-case font-normal">(optional)</span></label>
            <input
              type="tel"
              value={data.phone}
              onChange={e => onChange({ ...data, phone: e.target.value })}
              placeholder="(555) 000-0000"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Your Role</label>
            <select
              value={data.role}
              onChange={e => onChange({ ...data, role: e.target.value })}
              className={inputCls}
            >
              <option value="track_owner">I&apos;m the track owner</option>
              <option value="promoter">I&apos;m the promoter</option>
              <option value="scoring">I manage scoring</option>
            </select>
          </div>
        </div>

        {error && (
          <p className="mt-4 text-sm text-red-400 bg-red-900/20 border border-red-900/40 rounded-lg px-4 py-3">{error}</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={pending}
          style={{ backgroundColor: accentColor }}
          className="mt-6 w-full py-4 text-white font-black text-base rounded-xl disabled:opacity-50 transition-opacity"
        >
          Continue →
        </button>
      </div>
    </div>
  )
}
