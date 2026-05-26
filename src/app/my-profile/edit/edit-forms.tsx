'use client'

import { useState, useTransition } from 'react'
import { updatePersonalInfo, updateKartInfo } from '@/app/actions/driver-profile'

const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY']

interface Driver { id: string; first_name: string; last_name: string; city: string | null; state: string | null; bio: string | null; avatar_url: string | null }
interface Car { id: string; car_number: string; color: string | null; make: string | null }

function Toast({ msg, error }: { msg: string; error?: boolean }) {
  return (
    <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl font-semibold text-sm shadow-2xl ${error ? 'bg-red-900 text-red-100 border border-red-700' : 'bg-[#22C55E] text-black'}`}>
      {msg}
    </div>
  )
}

export function EditForms({ driver, car }: { driver: Driver; car: Car | null }) {
  // Personal state
  const [firstName, setFirstName] = useState(driver.first_name)
  const [lastName, setLastName] = useState(driver.last_name)
  const [city, setCity] = useState(driver.city ?? '')
  const [state, setState] = useState(driver.state ?? '')
  const [bio, setBio] = useState(driver.bio ?? '')
  const [avatarUrl, setAvatarUrl] = useState(driver.avatar_url ?? '')
  const [personalToast, setPersonalToast] = useState<{ msg: string; error?: boolean } | null>(null)
  const [personalPending, startPersonal] = useTransition()

  // Kart state
  const [color, setColor] = useState(car?.color ?? '#22C55E')
  const [hexInput, setHexInput] = useState(car?.color ?? '#22C55E')
  const [make, setMake] = useState(car?.make ?? '')
  const [kartToast, setKartToast] = useState<{ msg: string; error?: boolean } | null>(null)
  const [kartPending, startKart] = useTransition()

  function syncHex(val: string) {
    setHexInput(val)
    if (/^#[0-9A-Fa-f]{6}$/.test(val)) setColor(val)
  }

  function showToast(setter: typeof setPersonalToast, msg: string, error?: boolean) {
    setter({ msg, error })
    setTimeout(() => setter(null), 3000)
  }

  function savePersonal() {
    startPersonal(async () => {
      const result = await updatePersonalInfo(driver.id, {
        first_name: firstName, last_name: lastName,
        city: city || null, state: state || null,
        bio: bio || null, avatar_url: avatarUrl || null,
      })
      if (result.error) showToast(setPersonalToast, result.error, true)
      else showToast(setPersonalToast, '✓ Profile saved!')
    })
  }

  function saveKart() {
    startKart(async () => {
      const result = await updateKartInfo(driver.id, { color: color || null, make: make || null })
      if (result.error) showToast(setKartToast, result.error, true)
      else showToast(setKartToast, '✓ Kart saved!')
    })
  }

  const inputCls = 'w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm placeholder-zinc-600 focus:outline-none focus:border-[#22C55E] transition-colors'
  const labelCls = 'block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider'

  return (
    <div className="space-y-8">

      {/* Personal Info */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <h2 className="text-lg font-black text-white mb-5">Personal Info</h2>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>First Name</label>
              <input className={inputCls} value={firstName} onChange={e => setFirstName(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Last Name</label>
              <input className={inputCls} value={lastName} onChange={e => setLastName(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>City</label>
              <input className={inputCls} value={city} onChange={e => setCity(e.target.value)} placeholder="DeMotte" />
            </div>
            <div>
              <label className={labelCls}>State</label>
              <select className={inputCls} value={state} onChange={e => setState(e.target.value)}>
                <option value="">—</option>
                {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Bio <span className="text-zinc-600 normal-case font-normal">({bio.length}/500)</span></label>
            <textarea
              className={`${inputCls} resize-none h-28`}
              value={bio}
              onChange={e => setBio(e.target.value.slice(0, 500))}
              placeholder="Tell your racing story..."
            />
          </div>
          <div>
            <label className={labelCls}>Photo URL</label>
            <input className={inputCls} value={avatarUrl} onChange={e => setAvatarUrl(e.target.value)} placeholder="https://..." />
            {avatarUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="Preview" className="mt-2 w-16 h-16 rounded-full object-cover border border-zinc-700" onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
            )}
          </div>
        </div>
        <div className="mt-5 flex items-center gap-4">
          <button
            onClick={savePersonal}
            disabled={personalPending}
            className="bg-[#22C55E] hover:bg-green-400 text-black font-bold px-6 py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50"
          >
            {personalPending ? 'Saving...' : 'Save Personal Info'}
          </button>
        </div>
      </section>

      {/* Kart Info */}
      <section id="kart" className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <h2 className="text-lg font-black text-white mb-5">Kart Info</h2>
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Car Number</label>
            <input className={`${inputCls} opacity-50 cursor-not-allowed`} value={car?.car_number ?? '—'} disabled />
            <p className="text-zinc-600 text-xs mt-1">Contact your track admin to change your car number.</p>
          </div>
          <div>
            <label className={labelCls}>Car Color</label>
            {/* Live preview */}
            <div className="flex items-center gap-4 p-4 rounded-xl mb-3" style={{ background: `${color}10`, border: `1px solid ${color}30` }}>
              <div className="w-16 h-16 rounded-xl flex items-center justify-center border-2" style={{ color, borderColor: color, background: `${color}15` }}>
                <span className="text-2xl font-black">{car?.car_number ?? '7'}</span>
              </div>
              <div>
                <p className="text-white font-bold text-sm">#{car?.car_number ?? '7'}</p>
                <p className="text-zinc-400 text-xs mt-0.5 font-mono">{color}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <input type="color" value={color} onChange={e => { setColor(e.target.value); setHexInput(e.target.value) }} className="w-12 h-12 rounded-lg border border-zinc-700 cursor-pointer bg-zinc-900" />
              <input
                className={`${inputCls} w-36 font-mono`}
                value={hexInput}
                onChange={e => syncHex(e.target.value)}
                placeholder="#22C55E"
                maxLength={7}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Kart Make</label>
            <input className={inputCls} value={make} onChange={e => setMake(e.target.value)} placeholder="Birel, Tony Kart, CRG..." />
          </div>
        </div>
        <div className="mt-5">
          <button
            onClick={saveKart}
            disabled={kartPending}
            className="bg-[#22C55E] hover:bg-green-400 text-black font-bold px-6 py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50"
          >
            {kartPending ? 'Saving...' : 'Save Kart Info'}
          </button>
        </div>
      </section>

      {personalToast && <Toast msg={personalToast.msg} error={personalToast.error} />}
      {kartToast && <Toast msg={kartToast.msg} error={kartToast.error} />}
    </div>
  )
}
