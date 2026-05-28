'use client'

import { useRef, useState, useTransition } from 'react'
import { saveTrackSettings } from '@/app/actions/settings'

interface TenantData {
  name: string
  city: string | null
  state: string | null
  description: string | null
  website: string | null
  phone: string | null
  email: string | null
  logo_url: string | null
  primary_color: string | null
}

interface ConfigData {
  track_length_desc: string | null
  race_director: string | null
  lapmonitor_track_id: string | null
  social: {
    facebook: string | null
    instagram: string | null
    youtube: string | null
  } | null
  cover_photo_url: string | null
  founded_year: number | null
  admission_general: number | null
  admission_pit: number | null
  directions_url: string | null
  announcement_text: string | null
  announcement_active: boolean
  youtube_embed_url: string | null
}

interface Props {
  tenant: TenantData
  config: ConfigData
}

export function SettingsForm({ tenant, config }: Props) {
  const [pending, startTransition] = useTransition()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [color, setColor] = useState(tenant.primary_color ?? '#E8651A')
  const formRef = useRef<HTMLFormElement>(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formRef.current) return
    const fd = new FormData(formRef.current)
    setError(null)
    setSaved(false)
    startTransition(async () => {
      const result = await saveTrackSettings(fd)
      if (result.error) {
        setError(result.error)
      } else {
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
      }
    })
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">

      {/* Track Info */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-5">
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Track Info</h2>

        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">Track Name</label>
          <input
            name="name"
            type="text"
            defaultValue={tenant.name}
            required
            className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A]"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">City</label>
            <input
              name="city"
              type="text"
              defaultValue={tenant.city ?? ''}
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">State</label>
            <input
              name="state"
              type="text"
              defaultValue={tenant.state ?? ''}
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A]"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">Track Description</label>
          <textarea
            name="description"
            rows={3}
            defaultValue={tenant.description ?? ''}
            placeholder="About your track — shown on your public fan page..."
            className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#E8651A] resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Track Length</label>
            <input
              name="track_length"
              type="text"
              defaultValue={config.track_length_desc ?? ''}
              placeholder="e.g. 1/8 mile"
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Race Director</label>
            <input
              name="race_director"
              type="text"
              defaultValue={config.race_director ?? ''}
              placeholder="Name"
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Phone</label>
            <input
              name="phone"
              type="tel"
              defaultValue={tenant.phone ?? ''}
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Email</label>
            <input
              name="email"
              type="email"
              defaultValue={tenant.email ?? ''}
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A]"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">Website</label>
          <input
            name="website"
            type="url"
            defaultValue={tenant.website ?? ''}
            placeholder="https://yourtrack.com"
            className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
          />
        </div>
      </div>

      {/* Branding */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-5">
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Branding</h2>

        <div className="flex items-start gap-6">
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Primary Color</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                name="primary_color"
                value={color}
                onChange={e => setColor(e.target.value)}
                className="w-14 h-11 rounded-lg cursor-pointer border-0 bg-transparent"
              />
              <input
                type="text"
                value={color}
                onChange={e => {
                  const v = e.target.value
                  if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setColor(v)
                }}
                className="flex-1 rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#E8651A]"
                placeholder="#E8651A"
              />
            </div>
            <p className="text-[10px] text-zinc-600 mt-1.5">Used on your public fan page and registration page.</p>
          </div>
          <div
            className="w-32 h-24 rounded-2xl flex items-center justify-center flex-shrink-0 border border-white/10"
            style={{ background: `${color}20`, borderColor: `${color}40` }}
          >
            <div className="text-2xl font-black" style={{ color }}>T4</div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">Logo URL</label>
          <input
            name="logo_url"
            type="url"
            defaultValue={tenant.logo_url ?? ''}
            placeholder="https://..."
            className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
          />
        </div>
      </div>

      {/* Social Media */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Social Media</h2>
          <p className="text-xs text-zinc-600 mt-1">Links shown on your public fan page.</p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-900/30 border border-blue-900/40 flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </div>
            <input
              name="facebook"
              type="url"
              defaultValue={(config.social?.facebook) ?? ''}
              placeholder="https://facebook.com/yourtrack"
              className="flex-1 rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-pink-900/30 border border-pink-900/40 flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-pink-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
            </div>
            <input
              name="instagram"
              type="url"
              defaultValue={(config.social?.instagram) ?? ''}
              placeholder="https://instagram.com/yourtrack"
              className="flex-1 rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-900/30 border border-red-900/40 flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-red-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
            </div>
            <input
              name="youtube"
              type="url"
              defaultValue={(config.social?.youtube) ?? ''}
              placeholder="https://youtube.com/@yourtrack"
              className="flex-1 rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
            />
          </div>
        </div>
      </div>

      {/* Track Profile — Fan Page */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Fan Page Profile</h2>
          <p className="text-xs text-zinc-600 mt-1">Shown on your public track page at turn4.live/{tenant.name.toLowerCase().replace(/\s+/g, '-')}</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">Cover Photo URL</label>
          <input
            name="cover_photo_url"
            type="url"
            defaultValue={config.cover_photo_url ?? ''}
            placeholder="https://yourtrack.com/cover.jpg (2400×800 recommended)"
            className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Year Founded</label>
            <input
              name="founded_year"
              type="number"
              defaultValue={config.founded_year ?? ''}
              placeholder="e.g. 1998"
              min="1900"
              max={new Date().getFullYear()}
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Directions URL</label>
            <input
              name="directions_url"
              type="url"
              defaultValue={config.directions_url ?? ''}
              placeholder="https://maps.google.com/..."
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">General Admission ($)</label>
            <input
              name="admission_general"
              type="number"
              defaultValue={config.admission_general ?? ''}
              placeholder="15"
              min="0"
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Pit Pass ($)</label>
            <input
              name="admission_pit"
              type="number"
              defaultValue={config.admission_pit ?? ''}
              placeholder="30"
              min="0"
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">Featured YouTube Video</label>
          <input
            name="youtube_embed_url"
            type="url"
            defaultValue={config.youtube_embed_url ?? ''}
            placeholder="https://www.youtube.com/watch?v=..."
            className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
          />
          <p className="text-[10px] text-zinc-600 mt-1.5">Paste a YouTube watch URL or embed URL. Shown as a video player on your fan page.</p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Announcement Banner</label>
            <textarea
              name="announcement_text"
              rows={2}
              defaultValue={config.announcement_text ?? ''}
              placeholder="Rainout notice, special event, rule change, registration open..."
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#E8651A] resize-none"
            />
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              name="announcement_active"
              defaultChecked={config.announcement_active}
              className="w-4 h-4 rounded border-zinc-600 bg-zinc-800 text-[#E8651A] focus:ring-[#E8651A]"
            />
            <span className="text-sm text-zinc-300">Show announcement banner on fan page</span>
          </label>
        </div>
      </div>

      {/* Timing Integration */}
      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Timing Integration</h2>
          <p className="text-xs text-zinc-600 mt-1">Connect your lap timing system for automatic results.</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">
            LapMonitor Track ID
            <a href="https://lapmonitor.live" target="_blank" rel="noopener noreferrer" className="ml-2 text-xs text-[#E8651A] hover:text-green-400 transition-colors">lapmonitor.live ↗</a>
          </label>
          <input
            name="lapmonitor_track_id"
            type="text"
            defaultValue={config.lapmonitor_track_id ?? ''}
            placeholder="e.g. 199025113"
            className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600 font-mono"
          />
          <p className="text-[10px] text-zinc-600 mt-1.5">Your track ID from the LapMonitor portal. Enables live lap time ingestion during race night.</p>
        </div>
      </div>

      {/* Save */}
      <div className="flex items-center justify-between">
        {error && (
          <p className="text-sm text-red-400 font-medium">{error}</p>
        )}
        {saved && !error && (
          <p className="text-sm text-green-400 font-medium flex items-center gap-1.5">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
            Settings saved!
          </p>
        )}
        {!error && !saved && <div />}
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl text-white font-bold px-6 py-3 text-sm transition-all hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          style={{ background: '#E8651A' }}
        >
          {pending ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Saving…
            </>
          ) : 'Save Settings'}
        </button>
      </div>
    </form>
  )
}
