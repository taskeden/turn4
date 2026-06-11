'use client'

import { useState, useTransition } from 'react'
import { updateTrackField } from '@/app/actions/admin-privileged'

type TrackEditData = {
  id: string
  name: string
  slug: string
  city: string | null
  state: string | null
  description: string | null
  primary_color: string | null
  website: string | null
  email: string | null
  plan: string | null
  is_active: boolean | null
}

const PLAN_OPTIONS = [
  { value: 'free', label: 'Free' },
  { value: 'starter', label: 'Starter — $99/mo' },
  { value: 'pro', label: 'Pro — $249/mo' },
  { value: 'elite', label: 'Elite — $499/mo' },
]

export function TrackEditForm({ track, tenantId }: { track: TrackEditData; tenantId: string }) {
  const [values, setValues] = useState({
    name: track.name ?? '',
    slug: track.slug ?? '',
    city: track.city ?? '',
    state: track.state ?? '',
    description: track.description ?? '',
    primary_color: track.primary_color ?? '#E8651A',
    website: track.website ?? '',
    email: track.email ?? '',
    plan: track.plan ?? 'free',
    is_active: track.is_active ?? true,
  })
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    const fields: Record<string, unknown> = {
      name: values.name,
      slug: values.slug,
      city: values.city || null,
      state: values.state || null,
      description: values.description || null,
      primary_color: values.primary_color,
      website: values.website || null,
      email: values.email || null,
      plan: values.plan,
      is_active: values.is_active,
    }
    startTransition(async () => {
      const result = await updateTrackField(tenantId, fields)
      if (result.error) setError(result.error)
      else setSuccess(true)
    })
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-zinc-800">
        <h2 className="text-sm font-bold text-white">Edit Track</h2>
        <p className="text-xs text-zinc-500 mt-0.5">Changes are saved immediately to the database</p>
      </div>
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1.5">Name</label>
            <input
              type="text"
              value={values.name}
              onChange={e => setValues(prev => ({ ...prev, name: e.target.value }))}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E8651A] transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1.5">Slug</label>
            <input
              type="text"
              value={values.slug}
              onChange={e => setValues(prev => ({ ...prev, slug: e.target.value }))}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E8651A] transition-colors font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1.5">City</label>
            <input
              type="text"
              value={values.city}
              onChange={e => setValues(prev => ({ ...prev, city: e.target.value }))}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E8651A] transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1.5">State</label>
            <input
              type="text"
              value={values.state}
              onChange={e => setValues(prev => ({ ...prev, state: e.target.value }))}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E8651A] transition-colors"
              maxLength={2}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1.5">Website</label>
            <input
              type="url"
              value={values.website}
              onChange={e => setValues(prev => ({ ...prev, website: e.target.value }))}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E8651A] transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1.5">Contact Email</label>
            <input
              type="email"
              value={values.email}
              onChange={e => setValues(prev => ({ ...prev, email: e.target.value }))}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E8651A] transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1.5">Primary Color</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={values.primary_color}
                onChange={e => setValues(prev => ({ ...prev, primary_color: e.target.value }))}
                className="w-10 h-10 rounded border border-zinc-700 bg-zinc-800 cursor-pointer"
              />
              <input
                type="text"
                value={values.primary_color}
                onChange={e => setValues(prev => ({ ...prev, primary_color: e.target.value }))}
                className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E8651A] transition-colors font-mono"
                maxLength={7}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1.5">Plan</label>
            <select
              value={values.plan}
              onChange={e => setValues(prev => ({ ...prev, plan: e.target.value }))}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E8651A] transition-colors"
            >
              {PLAN_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1.5">Description</label>
          <textarea
            value={values.description}
            onChange={e => setValues(prev => ({ ...prev, description: e.target.value }))}
            rows={3}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E8651A] transition-colors resize-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setValues(prev => ({ ...prev, is_active: !prev.is_active }))}
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${values.is_active ? 'bg-[#E8651A]' : 'bg-zinc-700'}`}
          >
            <span
              className="inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform"
              style={{ transform: values.is_active ? 'translateX(1.1rem)' : 'translateX(0.1rem)' }}
            />
          </button>
          <span className="text-sm text-zinc-300">Track is {values.is_active ? 'active' : 'inactive'}</span>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}
        {success && <p className="text-sm text-green-400">Changes saved successfully</p>}

        <button
          type="submit"
          disabled={isPending}
          className="px-6 py-2.5 bg-[#E8651A] hover:brightness-110 text-black text-sm font-black rounded-lg transition-all disabled:opacity-50"
        >
          {isPending ? 'Saving…' : 'Save Changes'}
        </button>
      </form>
    </div>
  )
}
