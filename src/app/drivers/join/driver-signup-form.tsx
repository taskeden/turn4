'use client'

import { useState, useTransition } from 'react'
import { registerDriver } from '@/app/actions/driver-profile'

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA',
  'KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT',
  'VA','WA','WV','WI','WY',
]

const inputCls = 'w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-[#ff5a1f] transition-colors'
const labelCls = 'block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5'

export function DriverSignupForm() {
  const [pending, start] = useTransition()
  const [error, setError] = useState('')

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName]   = useState('')
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [carNumber, setCarNumber] = useState('')
  const [carColor, setCarColor]   = useState('#ff5a1f')
  const [city, setCity]           = useState('')
  const [state, setState]         = useState('IN')
  const [showPass, setShowPass]   = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!firstName.trim() || !lastName.trim()) { setError('First and last name are required.'); return }
    if (!email.trim()) { setError('Email is required.'); return }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return }
    if (!carNumber.trim()) { setError('Kart number is required.'); return }
    setError('')

    start(async () => {
      const result = await registerDriver({
        email: email.trim(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        carNumber: carNumber.trim(),
        carColor,
        city: city.trim(),
        state,
      })
      if (result.error) {
        setError(result.error)
        return
      }
      // Hard navigate so session cookie is picked up
      window.location.href = '/my-profile'
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Name row */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>First Name *</label>
          <input
            type="text"
            value={firstName}
            onChange={e => setFirstName(e.target.value)}
            placeholder="Travis"
            required
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Last Name *</label>
          <input
            type="text"
            value={lastName}
            onChange={e => setLastName(e.target.value)}
            placeholder="Pastrana"
            required
            className={inputCls}
          />
        </div>
      </div>

      {/* Email */}
      <div>
        <label className={labelCls}>Email *</label>
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="you@email.com"
          required
          className={inputCls}
        />
      </div>

      {/* Password */}
      <div>
        <label className={labelCls}>Password *</label>
        <div className="relative">
          <input
            type={showPass ? 'text' : 'password'}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="6+ characters"
            required
            className={`${inputCls} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPass(v => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors text-xs font-semibold"
          >
            {showPass ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>

      {/* Divider */}
      <div className="flex items-center gap-3 py-1">
        <div className="flex-1 border-t border-white/[0.06]" />
        <span className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest">Racing Info</span>
        <div className="flex-1 border-t border-white/[0.06]" />
      </div>

      {/* Car number + color */}
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <label className={labelCls}>Kart Number *</label>
          <input
            type="text"
            value={carNumber}
            onChange={e => setCarNumber(e.target.value)}
            placeholder="7"
            maxLength={4}
            required
            className={inputCls}
          />
        </div>
        <div className="flex-shrink-0">
          <label className={labelCls}>Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={carColor}
              onChange={e => setCarColor(e.target.value)}
              className="w-11 h-11 rounded-xl cursor-pointer border-0 bg-transparent p-0"
            />
            <div
              className="w-11 h-11 rounded-xl border border-white/[0.08] flex items-center justify-center font-black text-xs"
              style={{ backgroundColor: carColor, color: '#000' }}
            >
              #{carNumber || '?'}
            </div>
          </div>
        </div>
      </div>

      {/* Location */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>City</label>
          <input
            type="text"
            value={city}
            onChange={e => setCity(e.target.value)}
            placeholder="Indianapolis"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>State</label>
          <select
            value={state}
            onChange={e => setState(e.target.value)}
            className={`${inputCls} appearance-none`}
          >
            {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-500/40 text-red-400 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full font-black py-4 rounded-xl text-black text-base transition-all hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
        style={{ background: '#ff5a1f' }}
      >
        {pending ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Creating Your Profile…
          </span>
        ) : (
          'CREATE MY PROFILE →'
        )}
      </button>

      <p className="text-xs text-zinc-700 text-center">
        Free forever. No credit card needed.
      </p>
    </form>
  )
}
