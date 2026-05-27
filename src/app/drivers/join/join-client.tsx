'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { linkDriverToProfile, createAndLinkDriver } from '@/app/actions/driver-profile'

interface Candidate {
  id: string
  first_name: string
  last_name: string
  city: string | null
  state: string | null
  car_number: string | null
}

interface Tenant { id: string; name: string; slug: string }

interface Props {
  userId: string
  userEmail: string
  candidates: Candidate[]
  tenants: Tenant[]
}

export function JoinClient({ userId, userEmail, candidates }: Props) {
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<'claim' | 'new'>('claim')
  const [firstName, setFirstName] = useState(userEmail.split('@')[0] ?? '')
  const [lastName, setLastName] = useState('')
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const router = useRouter()

  const filtered = query.trim().length > 1
    ? candidates.filter(c => {
        const full = `${c.first_name} ${c.last_name}`.toLowerCase()
        return full.includes(query.toLowerCase())
      })
    : []

  function claim(driverId: string) {
    setError('')
    startTransition(async () => {
      const result = await linkDriverToProfile(userId, driverId)
      if (result.error) { setError(result.error); return }
      router.push('/my-profile')
    })
  }

  function createNew() {
    if (!firstName.trim() || !lastName.trim()) { setError('Enter your first and last name.'); return }
    setError('')
    startTransition(async () => {
      const result = await createAndLinkDriver(userId, userEmail, firstName.trim(), lastName.trim())
      if (result.error) { setError(result.error); return }
      router.push('/my-profile')
    })
  }

  const inputCls = 'w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-white text-sm placeholder-zinc-600 focus:outline-none focus:border-[#E8651A] transition-colors'

  return (
    <div className="space-y-6">
      {/* Mode toggle */}
      <div className="flex rounded-xl overflow-hidden border border-zinc-800">
        <button
          onClick={() => setMode('claim')}
          className={`flex-1 py-3 text-sm font-bold transition-colors ${mode === 'claim' ? 'bg-[#E8651A] text-black' : 'bg-zinc-900 text-zinc-400 hover:text-white'}`}
        >
          Find My Results
        </button>
        <button
          onClick={() => setMode('new')}
          className={`flex-1 py-3 text-sm font-bold transition-colors ${mode === 'new' ? 'bg-[#E8651A] text-black' : 'bg-zinc-900 text-zinc-400 hover:text-white'}`}
        >
          New Driver
        </button>
      </div>

      {mode === 'claim' && (
        <div>
          <p className="text-zinc-400 text-sm mb-3">Search for your name in the Turn4 driver records:</p>
          <input
            className={inputCls}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Type your name..."
            autoFocus
          />
          {query.trim().length > 1 && filtered.length === 0 && (
            <p className="text-zinc-600 text-sm mt-3">No matches found. Try a different spelling or create a new profile.</p>
          )}
          {filtered.length > 0 && (
            <div className="mt-3 space-y-2">
              {filtered.map(c => (
                <div key={c.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex items-center justify-between hover:border-zinc-600 transition-colors">
                  <div>
                    <p className="text-white font-bold">{c.first_name} {c.last_name}</p>
                    <p className="text-zinc-500 text-xs mt-0.5">
                      {c.car_number && <span className="mr-2">#{c.car_number}</span>}
                      {[c.city, c.state].filter(Boolean).join(', ')}
                    </p>
                  </div>
                  <button
                    onClick={() => claim(c.id)}
                    disabled={pending}
                    className="bg-[#E8651A] hover:bg-green-400 text-black font-bold px-4 py-2 rounded-lg text-sm transition-colors disabled:opacity-50"
                  >
                    {pending ? '...' : "That's me"}
                  </button>
                </div>
              ))}
            </div>
          )}
          <button
            onClick={() => setMode('new')}
            className="mt-4 text-zinc-500 text-sm hover:text-zinc-300 transition-colors underline"
          >
            Not finding yourself? Create a new profile →
          </button>
        </div>
      )}

      {mode === 'new' && (
        <div className="space-y-4">
          <p className="text-zinc-400 text-sm">Create your driver profile. You can add your car number and results later.</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">First Name</label>
              <input className={inputCls} value={firstName} onChange={e => setFirstName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Last Name</label>
              <input className={inputCls} value={lastName} onChange={e => setLastName(e.target.value)} />
            </div>
          </div>
          <button
            onClick={createNew}
            disabled={pending}
            className="w-full bg-[#E8651A] hover:bg-green-400 text-black font-bold py-3 rounded-lg text-sm transition-colors disabled:opacity-50"
          >
            {pending ? 'Creating...' : 'Create My Driver Profile'}
          </button>
        </div>
      )}

      {error && <p className="text-red-400 text-sm">{error}</p>}
    </div>
  )
}
