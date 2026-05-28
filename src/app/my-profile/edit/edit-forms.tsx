'use client'

import { useState, useTransition } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { saveDriverSection, saveCarSection } from '@/app/actions/driver-profile'

const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
]

const ENGINE_TYPES = [
  'Box Stock Predator',
  'Clone LO206',
  'Briggs Animal',
  'Stock Predator',
  'Open',
  'Other',
]

const RACING_STYLES = [
  'Smooth',
  'Aggressive',
  'Strategic',
  'Unpredictable',
  'Whatever it takes',
]

const FAVORITE_CONDITIONS = [
  'Tacky',
  'Dry Slick',
  'Wet',
  'Heavy',
  'Whatever I can get',
]

interface DriverFull {
  id: string
  first_name: string
  last_name: string
  city: string | null
  state: string | null
  bio: string | null
  avatar_url: string | null
  profile_color: string | null
  number_graphic_url: string | null
  cover_photo_url: string | null
  racing_since: number | null
  favorite_track: string | null
  racing_style: string | null
  favorite_condition: string | null
  biggest_rival: string | null
  career_highlight: string | null
  pre_race_ritual: string | null
  kart_colors: string | null
  engine_type: string | null
  kart_make: string | null
  sponsor: string | null
  instagram_url: string | null
  facebook_url: string | null
  youtube_url: string | null
}

interface CarFull {
  id: string
  car_number: string
  color: string | null
  make: string | null
  photo_url: string | null
  number_graphic_url: string | null
}

interface ToastState {
  msg: string
  error?: boolean
}

function Toast({ msg, error }: ToastState) {
  return (
    <div
      className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl font-semibold text-sm shadow-2xl transition-all ${
        error
          ? 'bg-red-900 text-red-100 border border-red-700'
          : 'bg-[#E8651A] text-black'
      }`}
    >
      {msg}
    </div>
  )
}

async function uploadFile(
  file: File,
  bucket: string,
  driverId: string,
): Promise<string | null> {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
  const ext = file.name.split('.').pop()
  const path = `${driverId}_${Date.now()}.${ext}`
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { upsert: true })
  if (error) return null
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}

const inputCls =
  'w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm placeholder-zinc-600 focus:outline-none focus:border-[#E8651A] transition-colors'
const labelCls =
  'block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider'

export function EditForms({
  driver,
  car,
}: {
  driver: DriverFull
  car: CarFull | null
}) {
  // ── SECTION 1: IDENTITY ─────────────────────────────────────────────────
  const [profileColor, setProfileColor] = useState(
    driver.profile_color ?? car?.color ?? '#E8651A',
  )
  const [hexInput, setHexInput] = useState(
    driver.profile_color ?? car?.color ?? '#E8651A',
  )
  const [avatarUrl, setAvatarUrl] = useState(driver.avatar_url ?? '')
  const [coverUrl, setCoverUrl] = useState(driver.cover_photo_url ?? '')
  const [numberGraphicUrl, setNumberGraphicUrl] = useState(
    driver.number_graphic_url ?? '',
  )
  const [identityToast, setIdentityToast] = useState<ToastState | null>(null)
  const [identityPending, startIdentity] = useTransition()

  // ── SECTION 2: YOUR STORY ────────────────────────────────────────────────
  const [firstName, setFirstName] = useState(driver.first_name)
  const [lastName, setLastName] = useState(driver.last_name)
  const [city, setCity] = useState(driver.city ?? '')
  const [state, setState] = useState(driver.state ?? '')
  const [bio, setBio] = useState(driver.bio ?? '')
  const [racingSince, setRacingSince] = useState(
    driver.racing_since ? String(driver.racing_since) : '',
  )
  const [careerHighlight, setCareerHighlight] = useState(
    driver.career_highlight ?? '',
  )
  const [preRaceRitual, setPreRaceRitual] = useState(driver.pre_race_ritual ?? '')
  const [storyToast, setStoryToast] = useState<ToastState | null>(null)
  const [storyPending, startStory] = useTransition()

  // ── SECTION 3: KART INFO ─────────────────────────────────────────────────
  const [kartMake, setKartMake] = useState(driver.kart_make ?? '')
  const [engineType, setEngineType] = useState(driver.engine_type ?? '')
  const [kartColors, setKartColors] = useState(driver.kart_colors ?? '')
  const [sponsor, setSponsor] = useState(driver.sponsor ?? '')
  const [kartPhotoUrl, setKartPhotoUrl] = useState(car?.photo_url ?? '')
  const [kartToast, setKartToast] = useState<ToastState | null>(null)
  const [kartPending, startKart] = useTransition()

  // ── SECTION 4: RACING STYLE ──────────────────────────────────────────────
  const [racingStyle, setRacingStyle] = useState(driver.racing_style ?? '')
  const [favoriteCondition, setFavoriteCondition] = useState(
    driver.favorite_condition ?? '',
  )
  const [biggestRival, setBiggestRival] = useState(driver.biggest_rival ?? '')
  const [favoriteTrack, setFavoriteTrack] = useState(driver.favorite_track ?? '')
  const [styleToast, setStyleToast] = useState<ToastState | null>(null)
  const [stylePending, startStyle] = useTransition()

  // ── SECTION 5: SOCIAL MEDIA ──────────────────────────────────────────────
  const [instagramUrl, setInstagramUrl] = useState(driver.instagram_url ?? '')
  const [facebookUrl, setFacebookUrl] = useState(driver.facebook_url ?? '')
  const [youtubeUrl, setYoutubeUrl] = useState(driver.youtube_url ?? '')
  const [socialToast, setSocialToast] = useState<ToastState | null>(null)
  const [socialPending, startSocial] = useTransition()

  function showToast(
    setter: React.Dispatch<React.SetStateAction<ToastState | null>>,
    msg: string,
    error?: boolean,
  ) {
    setter({ msg, error })
    setTimeout(() => setter(null), 3000)
  }

  function syncHex(val: string) {
    setHexInput(val)
    if (/^#[0-9A-Fa-f]{6}$/.test(val)) setProfileColor(val)
  }

  // ── SAVE: IDENTITY ───────────────────────────────────────────────────────
  function saveIdentity() {
    startIdentity(async () => {
      const driverResult = await saveDriverSection(driver.id, {
        profile_color: profileColor || null,
        avatar_url: avatarUrl || null,
        cover_photo_url: coverUrl || null,
        number_graphic_url: numberGraphicUrl || null,
      })
      if (driverResult.error) {
        showToast(setIdentityToast, driverResult.error, true)
        return
      }
      // Also update car color to match profile color
      const carResult = await saveCarSection(driver.id, {
        color: profileColor || null,
      })
      if (carResult.error) {
        showToast(setIdentityToast, carResult.error, true)
        return
      }
      showToast(setIdentityToast, 'Identity saved!')
    })
  }

  // ── SAVE: STORY ──────────────────────────────────────────────────────────
  function saveStory() {
    if (!firstName.trim() || !lastName.trim()) {
      showToast(setStoryToast, 'First and last name are required.', true)
      return
    }
    startStory(async () => {
      const result = await saveDriverSection(driver.id, {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        city: city || null,
        state: state || null,
        bio: bio || null,
        racing_since: racingSince ? parseInt(racingSince, 10) : null,
        career_highlight: careerHighlight || null,
        pre_race_ritual: preRaceRitual || null,
      })
      if (result.error) showToast(setStoryToast, result.error, true)
      else showToast(setStoryToast, 'Story saved!')
    })
  }

  // ── SAVE: KART ───────────────────────────────────────────────────────────
  function saveKart() {
    startKart(async () => {
      const driverResult = await saveDriverSection(driver.id, {
        kart_make: kartMake || null,
        engine_type: engineType || null,
        kart_colors: kartColors || null,
        sponsor: sponsor || null,
      })
      if (driverResult.error) {
        showToast(setKartToast, driverResult.error, true)
        return
      }
      const carResult = await saveCarSection(driver.id, {
        photo_url: kartPhotoUrl || null,
        make: kartMake || null,
      })
      if (carResult.error) {
        showToast(setKartToast, carResult.error, true)
        return
      }
      showToast(setKartToast, 'Kart info saved!')
    })
  }

  // ── SAVE: RACING STYLE ───────────────────────────────────────────────────
  function saveStyle() {
    startStyle(async () => {
      const result = await saveDriverSection(driver.id, {
        racing_style: racingStyle || null,
        favorite_condition: favoriteCondition || null,
        biggest_rival: biggestRival || null,
        favorite_track: favoriteTrack || null,
      })
      if (result.error) showToast(setStyleToast, result.error, true)
      else showToast(setStyleToast, 'Racing style saved!')
    })
  }

  // ── SAVE: SOCIAL ─────────────────────────────────────────────────────────
  function saveSocial() {
    startSocial(async () => {
      const result = await saveDriverSection(driver.id, {
        instagram_url: instagramUrl || null,
        facebook_url: facebookUrl || null,
        youtube_url: youtubeUrl || null,
      })
      if (result.error) showToast(setSocialToast, result.error, true)
      else showToast(setSocialToast, 'Social links saved!')
    })
  }

  const carNumber = car?.car_number ?? '?'

  return (
    <div className="space-y-6">

      {/* ── SECTION 1: IDENTITY ─────────────────────────────────────────── */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <h2 className="text-lg font-black text-white mb-5">Identity</h2>
        <div className="space-y-5">

          {/* Racing Color */}
          <div>
            <label className={labelCls}>Racing Color</label>
            <p className="text-zinc-600 text-xs mb-3">
              Your racing color — appears on your profile, standings, and results everywhere
            </p>
            {/* Live preview */}
            <div
              className="flex items-center gap-4 p-4 rounded-xl mb-3"
              style={{
                background: `${profileColor}10`,
                border: `1px solid ${profileColor}30`,
              }}
            >
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center border-2 flex-shrink-0"
                style={{
                  color: profileColor,
                  borderColor: profileColor,
                  background: `${profileColor}15`,
                }}
              >
                <span className="text-2xl font-black">{carNumber}</span>
              </div>
              <div>
                <p className="text-white font-bold text-sm">#{carNumber}</p>
                <p className="text-zinc-400 text-xs mt-0.5 font-mono">{profileColor}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={profileColor}
                onChange={e => {
                  setProfileColor(e.target.value)
                  setHexInput(e.target.value)
                }}
                className="w-12 h-12 rounded-lg border border-zinc-700 cursor-pointer bg-zinc-900 flex-shrink-0"
              />
              <input
                className={`${inputCls} w-36 font-mono`}
                value={hexInput}
                onChange={e => syncHex(e.target.value)}
                placeholder="#E8651A"
                maxLength={7}
              />
            </div>
          </div>

          {/* Profile Photo */}
          <div>
            <label className={labelCls}>Profile Photo</label>
            <div className="flex items-start gap-3">
              <div className="flex-1 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer w-full px-4 py-2.5 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-300 hover:border-[#E8651A] transition-colors">
                  <svg className="w-4 h-4 text-zinc-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  Upload photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async e => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      const url = await uploadFile(file, 'driver-photos', driver.id)
                      if (url) setAvatarUrl(url)
                    }}
                  />
                </label>
                <input
                  className={inputCls}
                  value={avatarUrl}
                  onChange={e => setAvatarUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              {avatarUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt="Profile preview"
                  className="w-16 h-16 rounded-full object-cover border border-zinc-700 flex-shrink-0"
                  onError={e => {
                    ;(e.target as HTMLImageElement).style.display = 'none'
                  }}
                />
              )}
            </div>
          </div>

          {/* Cover Photo */}
          <div>
            <label className={labelCls}>Cover Photo</label>
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer w-full px-4 py-2.5 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-300 hover:border-[#E8651A] transition-colors">
                <svg className="w-4 h-4 text-zinc-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                Upload cover photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async e => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const url = await uploadFile(file, 'driver-covers', driver.id)
                    if (url) setCoverUrl(url)
                  }}
                />
              </label>
              <input
                className={inputCls}
                value={coverUrl}
                onChange={e => setCoverUrl(e.target.value)}
                placeholder="https://..."
              />
              {coverUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={coverUrl}
                  alt="Cover preview"
                  className="w-full rounded-xl object-cover border border-zinc-700"
                  style={{ aspectRatio: '3/1' }}
                  onError={e => {
                    ;(e.target as HTMLImageElement).style.display = 'none'
                  }}
                />
              )}
            </div>
          </div>

          {/* Number Graphic */}
          <div>
            <label className={labelCls}>Number Graphic</label>
            <p className="text-zinc-600 text-xs mb-2">
              Upload your car number graphic (PNG with transparent background) — replaces the number text on your profile
            </p>
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer w-full px-4 py-2.5 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-300 hover:border-[#E8651A] transition-colors">
                <svg className="w-4 h-4 text-zinc-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                Upload PNG graphic
                <input
                  type="file"
                  accept="image/png"
                  className="hidden"
                  onChange={async e => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const url = await uploadFile(file, 'number-graphics', driver.id)
                    if (url) setNumberGraphicUrl(url)
                  }}
                />
              </label>
              <input
                className={inputCls}
                value={numberGraphicUrl}
                onChange={e => setNumberGraphicUrl(e.target.value)}
                placeholder="https://..."
              />
              {numberGraphicUrl && (
                <div className="flex items-center justify-center p-4 bg-zinc-950 rounded-xl border border-zinc-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={numberGraphicUrl}
                    alt="Number graphic preview"
                    className="h-20 w-auto drop-shadow-lg"
                    onError={e => {
                      ;(e.target as HTMLImageElement).style.display = 'none'
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Car Number (read-only) */}
          <div>
            <label className={labelCls}>Car Number</label>
            <input
              className={`${inputCls} opacity-50 cursor-not-allowed`}
              value={car?.car_number ?? '—'}
              disabled
            />
            <p className="text-zinc-600 text-xs mt-1">
              Contact your track admin to change your car number.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <button
            onClick={saveIdentity}
            disabled={identityPending}
            className="bg-[#E8651A] hover:brightness-110 text-black font-bold px-6 py-2.5 rounded-lg text-sm transition-all disabled:opacity-50"
          >
            {identityPending ? 'Saving...' : 'Save Identity'}
          </button>
        </div>
      </section>

      {/* ── SECTION 2: YOUR STORY ────────────────────────────────────────── */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <h2 className="text-lg font-black text-white mb-5">Your Story</h2>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>First Name</label>
              <input
                className={inputCls}
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Last Name</label>
              <input
                className={inputCls}
                value={lastName}
                onChange={e => setLastName(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>City</label>
              <input
                className={inputCls}
                value={city}
                onChange={e => setCity(e.target.value)}
                placeholder="DeMotte"
              />
            </div>
            <div>
              <label className={labelCls}>State</label>
              <select
                className={inputCls}
                value={state}
                onChange={e => setState(e.target.value)}
              >
                <option value="">—</option>
                {US_STATES.map(s => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>
              Bio{' '}
              <span className="text-zinc-600 normal-case font-normal">
                ({bio.length}/1000)
              </span>
            </label>
            <textarea
              className={`${inputCls} resize-none h-28`}
              value={bio}
              onChange={e => setBio(e.target.value.slice(0, 1000))}
              placeholder="Tell your racing story..."
            />
          </div>
          <div>
            <label className={labelCls}>Racing Since</label>
            <input
              type="number"
              className={inputCls}
              value={racingSince}
              onChange={e => setRacingSince(e.target.value)}
              placeholder="2019"
              min={1950}
              max={new Date().getFullYear()}
            />
          </div>
          <div>
            <label className={labelCls}>
              Career Highlight{' '}
              <span className="text-zinc-600 normal-case font-normal">
                ({careerHighlight.length}/300)
              </span>
            </label>
            <textarea
              className={`${inputCls} resize-none h-20`}
              value={careerHighlight}
              onChange={e => setCareerHighlight(e.target.value.slice(0, 300))}
              placeholder="Your proudest racing moment..."
            />
          </div>
          <div>
            <label className={labelCls}>
              Pre-Race Ritual{' '}
              <span className="text-zinc-600 normal-case font-normal">
                ({preRaceRitual.length}/200)
              </span>
            </label>
            <textarea
              className={`${inputCls} resize-none h-16`}
              value={preRaceRitual}
              onChange={e => setPreRaceRitual(e.target.value.slice(0, 200))}
              placeholder="What do you do before the feature?"
            />
          </div>
        </div>
        <div className="mt-6">
          <button
            onClick={saveStory}
            disabled={storyPending}
            className="bg-[#E8651A] hover:brightness-110 text-black font-bold px-6 py-2.5 rounded-lg text-sm transition-all disabled:opacity-50"
          >
            {storyPending ? 'Saving...' : 'Save Story'}
          </button>
        </div>
      </section>

      {/* ── SECTION 3: KART INFO ─────────────────────────────────────────── */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <h2 className="text-lg font-black text-white mb-5">Kart Info</h2>
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Kart Make</label>
            <input
              className={inputCls}
              value={kartMake}
              onChange={e => setKartMake(e.target.value)}
              placeholder="Birel, Tony Kart, CRG..."
            />
          </div>
          <div>
            <label className={labelCls}>Engine Type</label>
            <select
              className={inputCls}
              value={engineType}
              onChange={e => setEngineType(e.target.value)}
            >
              <option value="">—</option>
              {ENGINE_TYPES.map(t => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Kart Colors</label>
            <input
              className={inputCls}
              value={kartColors}
              onChange={e => setKartColors(e.target.value)}
              placeholder="Orange, black, and white"
            />
          </div>
          <div>
            <label className={labelCls}>Sponsor</label>
            <input
              className={inputCls}
              value={sponsor}
              onChange={e => setSponsor(e.target.value)}
              placeholder="Your sponsor or team name"
            />
          </div>
          <div>
            <label className={labelCls}>Kart Photo</label>
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer w-full px-4 py-2.5 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-300 hover:border-[#E8651A] transition-colors">
                <svg className="w-4 h-4 text-zinc-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                Upload kart photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async e => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const url = await uploadFile(file, 'kart-photos', driver.id)
                    if (url) setKartPhotoUrl(url)
                  }}
                />
              </label>
              <input
                className={inputCls}
                value={kartPhotoUrl}
                onChange={e => setKartPhotoUrl(e.target.value)}
                placeholder="https://..."
              />
              {kartPhotoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={kartPhotoUrl}
                  alt="Kart photo preview"
                  className="w-full rounded-xl object-cover border border-zinc-700 max-h-48"
                  onError={e => {
                    ;(e.target as HTMLImageElement).style.display = 'none'
                  }}
                />
              )}
            </div>
          </div>
        </div>
        <div className="mt-6">
          <button
            onClick={saveKart}
            disabled={kartPending}
            className="bg-[#E8651A] hover:brightness-110 text-black font-bold px-6 py-2.5 rounded-lg text-sm transition-all disabled:opacity-50"
          >
            {kartPending ? 'Saving...' : 'Save Kart Info'}
          </button>
        </div>
      </section>

      {/* ── SECTION 4: RACING STYLE ──────────────────────────────────────── */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <h2 className="text-lg font-black text-white mb-5">Racing Style</h2>
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Racing Style</label>
            <select
              className={inputCls}
              value={racingStyle}
              onChange={e => setRacingStyle(e.target.value)}
            >
              <option value="">—</option>
              {RACING_STYLES.map(s => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Favorite Track Condition</label>
            <select
              className={inputCls}
              value={favoriteCondition}
              onChange={e => setFavoriteCondition(e.target.value)}
            >
              <option value="">—</option>
              {FAVORITE_CONDITIONS.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Biggest Rival</label>
            <input
              className={inputCls}
              value={biggestRival}
              onChange={e => setBiggestRival(e.target.value)}
              placeholder="Who pushes you the most?"
            />
          </div>
          <div>
            <label className={labelCls}>Favorite Track</label>
            <input
              className={inputCls}
              value={favoriteTrack}
              onChange={e => setFavoriteTrack(e.target.value)}
              placeholder="The Handle, Heartland..."
            />
          </div>
        </div>
        <div className="mt-6">
          <button
            onClick={saveStyle}
            disabled={stylePending}
            className="bg-[#E8651A] hover:brightness-110 text-black font-bold px-6 py-2.5 rounded-lg text-sm transition-all disabled:opacity-50"
          >
            {stylePending ? 'Saving...' : 'Save Racing Style'}
          </button>
        </div>
      </section>

      {/* ── SECTION 5: SOCIAL MEDIA ──────────────────────────────────────── */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <h2 className="text-lg font-black text-white mb-5">Social Media</h2>
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Instagram</label>
            <input
              className={inputCls}
              value={instagramUrl}
              onChange={e => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/yourhandle"
              type="url"
            />
          </div>
          <div>
            <label className={labelCls}>Facebook</label>
            <input
              className={inputCls}
              value={facebookUrl}
              onChange={e => setFacebookUrl(e.target.value)}
              placeholder="https://facebook.com/yourpage"
              type="url"
            />
          </div>
          <div>
            <label className={labelCls}>YouTube</label>
            <input
              className={inputCls}
              value={youtubeUrl}
              onChange={e => setYoutubeUrl(e.target.value)}
              placeholder="https://youtube.com/yourchannel"
              type="url"
            />
          </div>
        </div>
        <div className="mt-6">
          <button
            onClick={saveSocial}
            disabled={socialPending}
            className="bg-[#E8651A] hover:brightness-110 text-black font-bold px-6 py-2.5 rounded-lg text-sm transition-all disabled:opacity-50"
          >
            {socialPending ? 'Saving...' : 'Save Social Links'}
          </button>
        </div>
      </section>

      {/* Toasts */}
      {identityToast && <Toast msg={identityToast.msg} error={identityToast.error} />}
      {storyToast && <Toast msg={storyToast.msg} error={storyToast.error} />}
      {kartToast && <Toast msg={kartToast.msg} error={kartToast.error} />}
      {styleToast && <Toast msg={styleToast.msg} error={styleToast.error} />}
      {socialToast && <Toast msg={socialToast.msg} error={socialToast.error} />}
    </div>
  )
}
