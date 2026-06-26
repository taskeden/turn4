'use client'

import { useState, useTransition } from 'react'
import { updateDriverProfile, claimDriverProfile } from '@/app/actions/drivers'

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA',
  'KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT',
  'VA','WA','WV','WI','WY',
]

interface Driver {
  id: string
  first_name: string
  last_name: string
  city: string | null
  state: string | null
  bio: string | null
  avatar_url: string | null
}

interface Car {
  car_number: string
  color: string | null
}

interface Candidate {
  id: string
  first_name: string
  last_name: string
  city: string | null
  state: string | null
  car_number: string | null
}

interface Props {
  userId: string
  userEmail: string
  driver: Driver | null
  car: Car | null
  claimCandidates: Candidate[]
}

export function ProfileForm({ userId, userEmail, driver, car, claimCandidates }: Props) {
  // Profile edit state
  const [firstName, setFirstName] = useState(driver?.first_name ?? '')
  const [lastName, setLastName] = useState(driver?.last_name ?? '')
  const [city, setCity] = useState(driver?.city ?? '')
  const [state, setState] = useState(driver?.state ?? '')
  const [bio, setBio] = useState(driver?.bio ?? '')
  const [avatarUrl, setAvatarUrl] = useState(driver?.avatar_url ?? '')
  const [color, setColor] = useState(car?.color ?? '#ff5a1f')
  const [hexInput, setHexInput] = useState(car?.color ?? '#ff5a1f')
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [savePending, startSave] = useTransition()

  // Claiming state
  const [claimQuery, setClaimQuery] = useState('')
  const [claimingId, setClaimingId] = useState<string | null>(null)
  const [claimError, setClaimError] = useState('')
  const [claimPending, startClaim] = useTransition()

  function syncHex(val: string) {
    setHexInput(val)
    if (/^#[0-9A-Fa-f]{6}$/.test(val)) setColor(val)
  }

  function syncColor(val: string) {
    setColor(val)
    setHexInput(val)
  }

  function handleSave() {
    if (!driver) return
    setSaved(false)
    setSaveError('')
    startSave(async () => {
      const result = await updateDriverProfile(driver.id, {
        first_name: firstName,
        last_name: lastName,
        city: city || null,
        state: state || null,
        bio: bio || null,
        avatar_url: avatarUrl || null,
        car_color: color,
      })
      if (result.error) {
        setSaveError(result.error)
      } else {
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
      }
    })
  }

  function handleClaim(candidateId: string) {
    setClaimError('')
    setClaimingId(candidateId)
    startClaim(async () => {
      const result = await claimDriverProfile(userId, candidateId)
      if (result.error) {
        setClaimError(result.error)
        setClaimingId(null)
      }
      // On success, page will revalidate and show profile form
    })
  }

  const filteredCandidates = claimQuery.trim()
    ? claimCandidates.filter(c => {
        const name = `${c.first_name} ${c.last_name}`.toLowerCase()
        return name.includes(claimQuery.toLowerCase()) ||
          (c.car_number ?? '').includes(claimQuery)
      })
    : claimCandidates

  // ── No driver linked — show claiming flow ──────────────────────────────────
  if (!driver) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-white">Your Profile</h1>
          <p className="text-zinc-500 text-sm mt-1">{userEmail}</p>
        </div>

        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-white">Find Your Driver Profile</h2>
            <p className="text-zinc-500 text-xs mt-1">
              Your account isn&apos;t linked to a driver yet. Search for your name below to claim your profile.
            </p>
          </div>

          {claimCandidates.length > 0 ? (
            <>
              <input
                type="text"
                value={claimQuery}
                onChange={e => setClaimQuery(e.target.value)}
                placeholder="Search by name or kart number…"
                className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/[0.2]"
              />

              <div className="space-y-2 max-h-80 overflow-y-auto">
                {filteredCandidates.length === 0 ? (
                  <p className="text-zinc-600 text-sm text-center py-4">No drivers match your search.</p>
                ) : (
                  filteredCandidates.map(candidate => (
                    <div
                      key={candidate.id}
                      className="flex items-center justify-between gap-3 p-3 bg-zinc-800/50 rounded-xl border border-white/[0.06]"
                    >
                      <div className="flex items-center gap-3">
                        {candidate.car_number && (
                          <span className="text-lg font-black text-zinc-300 w-8 text-center flex-shrink-0">
                            {candidate.car_number}
                          </span>
                        )}
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {candidate.first_name} {candidate.last_name}
                          </p>
                          {(candidate.city || candidate.state) && (
                            <p className="text-xs text-zinc-500">
                              {[candidate.city, candidate.state].filter(Boolean).join(', ')}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleClaim(candidate.id)}
                        disabled={claimPending && claimingId === candidate.id}
                        className="text-xs font-bold px-3 py-1.5 rounded-lg bg-white text-black hover:bg-zinc-200 transition-colors disabled:opacity-50 flex-shrink-0"
                      >
                        {claimPending && claimingId === candidate.id ? 'Claiming…' : 'Claim Profile'}
                      </button>
                    </div>
                  ))
                )}
              </div>

              {claimError && <p className="text-xs text-red-400">{claimError}</p>}
            </>
          ) : (
            <p className="text-zinc-600 text-sm">
              No unclaimed driver profiles found. Contact your track admin to get set up.
            </p>
          )}
        </div>
      </div>
    )
  }

  // ── Driver linked — show profile edit ──────────────────────────────────────
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-black text-white">My Profile</h1>
          <p className="text-zinc-500 text-sm mt-1">{userEmail}</p>
        </div>
        {car?.car_number && (
          <div className="text-center flex-shrink-0">
            <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">#</p>
            <p className="text-4xl font-black leading-none" style={{ color }}>
              {car.car_number}
            </p>
          </div>
        )}
      </div>

      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-5">
        {/* Name */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1.5">First Name</label>
            <input
              value={firstName}
              onChange={e => setFirstName(e.target.value)}
              className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-white/[0.2]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1.5">Last Name</label>
            <input
              value={lastName}
              onChange={e => setLastName(e.target.value)}
              className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-white/[0.2]"
            />
          </div>
        </div>

        {/* Location */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1.5">City</label>
            <input
              value={city}
              onChange={e => setCity(e.target.value)}
              className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-white/[0.2]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1.5">State</label>
            <select
              value={state}
              onChange={e => setState(e.target.value)}
              className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-white/[0.2]"
            >
              <option value="">—</option>
              {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {/* Kart Color */}
        <div>
          <label className="block text-xs font-medium text-zinc-500 mb-1.5">Kart Color</label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={color}
              onChange={e => syncColor(e.target.value)}
              className="w-10 h-10 rounded-lg cursor-pointer border border-white/[0.08] bg-zinc-800 p-0.5"
            />
            <input
              type="text"
              value={hexInput}
              onChange={e => syncHex(e.target.value)}
              maxLength={7}
              placeholder="#ff5a1f"
              className="w-28 bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-white/[0.2]"
            />
            <div
              className="w-8 h-8 rounded-lg border border-white/[0.1] flex-shrink-0"
              style={{ backgroundColor: color }}
            />
            {car?.car_number && (
              <span
                className="text-xl font-black ml-1"
                style={{ color }}
              >
                #{car.car_number}
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-600 mt-1.5">
            This color shows your kart number throughout Turn4 — standings, driver cards, and results.
          </p>
        </div>

        {/* Kart number — read only */}
        {car?.car_number && (
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1.5">Kart Number</label>
            <div className="flex items-center gap-2">
              <input
                value={car.car_number}
                readOnly
                className="w-24 bg-zinc-900 border border-white/[0.04] rounded-lg px-3 py-2 text-sm text-zinc-400 cursor-not-allowed"
              />
              <span className="text-xs text-zinc-600">Contact your track admin to change your number.</span>
            </div>
          </div>
        )}

        {/* Bio */}
        <div>
          <label className="block text-xs font-medium text-zinc-500 mb-1.5">Bio</label>
          <textarea
            value={bio}
            onChange={e => setBio(e.target.value)}
            rows={2}
            placeholder="Tell your racing story…"
            className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/[0.2] resize-none"
          />
        </div>

        {/* Photo URL */}
        <div>
          <label className="block text-xs font-medium text-zinc-500 mb-1.5">Profile Photo URL</label>
          <input
            value={avatarUrl}
            onChange={e => setAvatarUrl(e.target.value)}
            placeholder="https://…"
            className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/[0.2]"
          />
        </div>

        {saveError && <p className="text-xs text-red-400">{saveError}</p>}

        <button
          onClick={handleSave}
          disabled={savePending}
          className="w-full py-2.5 rounded-xl text-sm font-bold bg-white text-black hover:bg-zinc-100 transition-colors disabled:opacity-50"
        >
          {savePending ? 'Saving…' : saved ? 'Saved ✓' : 'Save Profile'}
        </button>
      </div>
    </div>
  )
}
