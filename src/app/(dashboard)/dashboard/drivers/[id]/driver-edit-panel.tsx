'use client'

import { useState, useTransition } from 'react'
import { updateDriverProfile } from '@/app/actions/drivers'

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA',
  'KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT',
  'VA','WA','WV','WI','WY',
]

interface Props {
  driverId: string
  initialFirstName: string
  initialLastName: string
  initialCity: string | null
  initialState: string | null
  initialBio: string | null
  initialAvatarUrl: string | null
  initialColor: string
}

export function DriverEditPanel({
  driverId,
  initialFirstName,
  initialLastName,
  initialCity,
  initialState,
  initialBio,
  initialAvatarUrl,
  initialColor,
}: Props) {
  const [open, setOpen] = useState(false)
  const [firstName, setFirstName] = useState(initialFirstName)
  const [lastName, setLastName] = useState(initialLastName)
  const [city, setCity] = useState(initialCity ?? '')
  const [state, setState] = useState(initialState ?? '')
  const [bio, setBio] = useState(initialBio ?? '')
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl ?? '')
  const [color, setColor] = useState(initialColor)
  const [hexInput, setHexInput] = useState(initialColor)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  function syncHex(val: string) {
    setHexInput(val)
    if (/^#[0-9A-Fa-f]{6}$/.test(val)) setColor(val)
  }

  function syncColor(val: string) {
    setColor(val)
    setHexInput(val)
  }

  function handleSave() {
    setSaved(false)
    setError('')
    startTransition(async () => {
      const result = await updateDriverProfile(driverId, {
        first_name: firstName,
        last_name: lastName,
        city: city || null,
        state: state || null,
        bio: bio || null,
        avatar_url: avatarUrl || null,
        car_color: color,
      })
      if (result.error) {
        setError(result.error)
      } else {
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
      }
    })
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-xs font-bold px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white transition-colors"
      >
        Edit Driver
      </button>
    )
  }

  return (
    <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-white">Edit Driver</h2>
        <button onClick={() => setOpen(false)} className="text-zinc-600 hover:text-zinc-300 text-xs">
          Cancel
        </button>
      </div>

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
          <div className="relative">
            <input
              type="color"
              value={color}
              onChange={e => syncColor(e.target.value)}
              className="w-10 h-10 rounded-lg cursor-pointer border border-white/[0.08] bg-zinc-800 p-0.5"
              title="Pick kart color"
            />
          </div>
          <input
            type="text"
            value={hexInput}
            onChange={e => syncHex(e.target.value)}
            maxLength={7}
            placeholder="#E8651A"
            className="w-28 bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-white/[0.2]"
          />
          <div
            className="w-8 h-8 rounded-lg border border-white/[0.1] flex-shrink-0"
            style={{ backgroundColor: color }}
          />
        </div>
        <p className="text-xs text-zinc-600 mt-1.5">This color shows on standings, driver cards, and results.</p>
      </div>

      {/* Bio */}
      <div>
        <label className="block text-xs font-medium text-zinc-500 mb-1.5">Bio</label>
        <textarea
          value={bio}
          onChange={e => setBio(e.target.value)}
          rows={2}
          className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-white/[0.2] resize-none"
        />
      </div>

      {/* Avatar URL */}
      <div>
        <label className="block text-xs font-medium text-zinc-500 mb-1.5">Photo URL</label>
        <input
          value={avatarUrl}
          onChange={e => setAvatarUrl(e.target.value)}
          placeholder="https://…"
          className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-white/[0.2]"
        />
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      <button
        onClick={handleSave}
        disabled={pending}
        className="w-full py-2.5 rounded-xl text-sm font-bold bg-white text-black hover:bg-zinc-100 transition-colors disabled:opacity-50"
      >
        {pending ? 'Saving…' : saved ? 'Saved ✓' : 'Save Changes'}
      </button>
    </div>
  )
}
