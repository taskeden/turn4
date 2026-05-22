'use client'

import { useState } from 'react'
import type { TrackData } from '../wizard'

interface Props {
  data: TrackData
  onChange: (data: TrackData) => void
  onNext: () => void
  onBack: () => void
  accentColor: string
}

const inputCls = "w-full bg-zinc-900/80 border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/20"
const labelCls = "block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wide"

const US_STATES = [
  { value: 'AL', label: 'Alabama' },
  { value: 'AK', label: 'Alaska' },
  { value: 'AZ', label: 'Arizona' },
  { value: 'AR', label: 'Arkansas' },
  { value: 'CA', label: 'California' },
  { value: 'CO', label: 'Colorado' },
  { value: 'CT', label: 'Connecticut' },
  { value: 'DE', label: 'Delaware' },
  { value: 'FL', label: 'Florida' },
  { value: 'GA', label: 'Georgia' },
  { value: 'HI', label: 'Hawaii' },
  { value: 'ID', label: 'Idaho' },
  { value: 'IL', label: 'Illinois' },
  { value: 'IN', label: 'Indiana' },
  { value: 'IA', label: 'Iowa' },
  { value: 'KS', label: 'Kansas' },
  { value: 'KY', label: 'Kentucky' },
  { value: 'LA', label: 'Louisiana' },
  { value: 'ME', label: 'Maine' },
  { value: 'MD', label: 'Maryland' },
  { value: 'MA', label: 'Massachusetts' },
  { value: 'MI', label: 'Michigan' },
  { value: 'MN', label: 'Minnesota' },
  { value: 'MS', label: 'Mississippi' },
  { value: 'MO', label: 'Missouri' },
  { value: 'MT', label: 'Montana' },
  { value: 'NE', label: 'Nebraska' },
  { value: 'NV', label: 'Nevada' },
  { value: 'NH', label: 'New Hampshire' },
  { value: 'NJ', label: 'New Jersey' },
  { value: 'NM', label: 'New Mexico' },
  { value: 'NY', label: 'New York' },
  { value: 'NC', label: 'North Carolina' },
  { value: 'ND', label: 'North Dakota' },
  { value: 'OH', label: 'Ohio' },
  { value: 'OK', label: 'Oklahoma' },
  { value: 'OR', label: 'Oregon' },
  { value: 'PA', label: 'Pennsylvania' },
  { value: 'RI', label: 'Rhode Island' },
  { value: 'SC', label: 'South Carolina' },
  { value: 'SD', label: 'South Dakota' },
  { value: 'TN', label: 'Tennessee' },
  { value: 'TX', label: 'Texas' },
  { value: 'UT', label: 'Utah' },
  { value: 'VT', label: 'Vermont' },
  { value: 'VA', label: 'Virginia' },
  { value: 'WA', label: 'Washington' },
  { value: 'WV', label: 'West Virginia' },
  { value: 'WI', label: 'Wisconsin' },
  { value: 'WY', label: 'Wyoming' },
]

function toSlug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export function S3Track({ data, onChange, onNext, onBack, accentColor }: Props) {
  const [errors, setErrors] = useState<Record<string, string>>({})

  function handleNext() {
    const errs: Record<string, string> = {}
    if (!data.name.trim()) errs.name = 'Track name required'
    if (!data.nickname.trim()) errs.nickname = 'Nickname required'
    if (!data.city.trim()) errs.city = 'City required'
    if (!data.state) errs.state = 'State required'
    setErrors(errs)
    if (Object.keys(errs).length === 0) onNext()
  }

  const surfaces = [
    { value: 'dirt', label: 'Dirt' },
    { value: 'asphalt', label: 'Asphalt' },
    { value: 'both', label: 'Both' },
  ]

  const trackLengths = ['1/16 mile', '1/8 mile', '1/4 mile', '3/8 mile', '1/2 mile', 'Other']

  return (
    <div className="flex items-start justify-center min-h-screen p-6 pt-16">
      <div className="w-full max-w-lg">
        <button onClick={onBack} className="text-zinc-500 hover:text-zinc-300 text-sm mb-6 flex items-center gap-1">
          ← Back
        </button>

        <h2 className="text-2xl font-black text-white mb-1">Tell us about your track</h2>
        <p className="text-zinc-500 text-sm mb-8">This info appears on your public track page.</p>

        <div className="space-y-5">
          <div>
            <label className={labelCls}>Track Name</label>
            <input
              type="text"
              value={data.name}
              onChange={e => {
                const val = e.target.value
                onChange({ ...data, name: val, slug: toSlug(val) })
              }}
              placeholder="Hoosier Kart Club"
              className={inputCls}
            />
            {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className={labelCls}>Nickname / Short Name</label>
            <input
              type="text"
              value={data.nickname}
              onChange={e => {
                const val = e.target.value
                onChange({ ...data, nickname: val, slug: toSlug(val) })
              }}
              placeholder="HKC"
              className={inputCls}
            />
            {data.slug && (
              <p className="text-xs text-zinc-600 mt-1">turn4.live/<span className="text-zinc-400">{data.slug}</span></p>
            )}
            {errors.nickname && <p className="text-xs text-red-400 mt-1">{errors.nickname}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>City</label>
              <input
                type="text"
                value={data.city}
                onChange={e => onChange({ ...data, city: e.target.value })}
                placeholder="Indianapolis"
                className={inputCls}
              />
              {errors.city && <p className="text-xs text-red-400 mt-1">{errors.city}</p>}
            </div>
            <div>
              <label className={labelCls}>State</label>
              <select
                value={data.state}
                onChange={e => onChange({ ...data, state: e.target.value })}
                className={inputCls}
              >
                {US_STATES.map(s => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              {errors.state && <p className="text-xs text-red-400 mt-1">{errors.state}</p>}
            </div>
          </div>

          <div>
            <label className={labelCls}>Surface</label>
            <div className="flex gap-2">
              {surfaces.map(s => (
                <button
                  key={s.value}
                  onClick={() => onChange({ ...data, surface: s.value })}
                  style={data.surface === s.value ? { backgroundColor: accentColor, borderColor: accentColor } : {}}
                  className={`flex-1 py-3 rounded-xl border text-sm font-semibold transition-all ${
                    data.surface === s.value
                      ? 'text-white'
                      : 'border-white/[0.08] text-zinc-400 hover:border-white/20'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>Track Length</label>
            <select
              value={data.length}
              onChange={e => onChange({ ...data, length: e.target.value })}
              className={inputCls}
            >
              {trackLengths.map(l => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Shape</label>
            <div className="flex items-center justify-between p-4 bg-zinc-900 border border-white/[0.08] rounded-xl">
              <div>
                <span className="text-sm text-white font-semibold">Oval</span>
              </div>
              <span className="text-xs text-zinc-500 bg-zinc-800 px-2 py-1 rounded">Only option for dirt oval karts</span>
            </div>
          </div>

          <div>
            <label className={labelCls}>Brand Color</label>
            <div className="flex items-center gap-3">
              <label className="cursor-pointer">
                <input
                  type="color"
                  value={data.primaryColor}
                  onChange={e => onChange({ ...data, primaryColor: e.target.value })}
                  className="sr-only"
                />
                <div
                  className="w-10 h-10 rounded-lg border-2 border-white/20"
                  style={{ backgroundColor: data.primaryColor }}
                />
              </label>
              <input
                type="text"
                value={data.primaryColor}
                onChange={e => {
                  const val = e.target.value
                  if (/^#[0-9a-fA-F]{0,6}$/.test(val)) {
                    onChange({ ...data, primaryColor: val })
                  }
                }}
                className="w-28 bg-zinc-900/80 border border-white/[0.08] rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-white/20"
              />
              <span className="text-xs text-zinc-500">Used for buttons & highlights</span>
            </div>
          </div>

          <div>
            <label className={labelCls}>Website <span className="text-zinc-600 normal-case font-normal">(optional)</span></label>
            <input
              type="url"
              value={data.websiteUrl}
              onChange={e => onChange({ ...data, websiteUrl: e.target.value })}
              placeholder="https://mytrack.com"
              className={inputCls}
            />
          </div>
        </div>

        <button
          onClick={handleNext}
          style={{ backgroundColor: accentColor }}
          className="mt-8 w-full py-4 text-white font-black text-base rounded-xl transition-opacity"
        >
          Continue →
        </button>
      </div>
    </div>
  )
}
