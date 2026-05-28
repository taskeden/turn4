'use client'

import { useActionState } from 'react'
import { registerForEvent, type RegistrationState } from '@/app/actions/registration'
import { formatDate } from '@/lib/utils'

const ENGINE_TYPES = ['Clone / LO206', 'Predator 212', 'Box Stock Predator', 'World Formula', 'Other']

interface Props {
  tenant: { id: string; name: string; slug: string }
  event: { id: string; name: string; slug: string; status: string; start_date: string | null }
  classes: { id: string; name: string; entry_fee: number | null }[]
  canRegister: boolean
}

export function RegistrationForm({ tenant, event, classes, canRegister }: Props) {
  const [state, action, pending] = useActionState<RegistrationState | undefined, FormData>(
    registerForEvent,
    undefined,
  )

  const primaryClass = classes[0]
  const entryFee = primaryClass?.entry_fee ?? null

  if (state?.success) {
    return (
      <div className="min-h-screen bg-[#1A1A1A] flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6"
            style={{ background: '#F26419' }}
          >
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          </div>
          <h1 className="text-2xl font-black text-white mb-2">You&apos;re registered!</h1>
          <p className="text-zinc-400 mb-1">{event.name}</p>
          <p className="text-zinc-500 text-sm mb-6">{formatDate(event.start_date)}</p>
          <div className="bg-zinc-900 border border-white/[0.08] rounded-2xl p-5 text-left space-y-3 mb-6">
            <div className="flex items-start gap-3">
              <svg className="w-4 h-4 text-zinc-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6l4 2" />
              </svg>
              <div>
                <p className="text-xs font-semibold text-zinc-400">Status</p>
                <p className="text-sm text-white">Pending — check in at the gate</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <svg className="w-4 h-4 text-zinc-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <div>
                <p className="text-xs font-semibold text-zinc-400">Entry fee</p>
                <p className="text-sm text-white">
                  {entryFee != null ? `$${entryFee.toFixed(2)}` : '$30.00'} — paid at the gate
                </p>
              </div>
            </div>
          </div>
          <p className="text-xs text-zinc-600">{tenant.name}</p>
        </div>
      </div>
    )
  }

  if (!canRegister) {
    return (
      <div className="min-h-screen bg-[#1A1A1A] flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="w-16 h-16 rounded-2xl bg-zinc-800 flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-xl font-black text-white mb-2">Registration {event.status === 'completed' ? 'closed' : 'not open yet'}</h1>
          <p className="text-zinc-500 text-sm">{event.name} · {formatDate(event.start_date)}</p>
          <p className="text-zinc-600 text-xs mt-4">{tenant.name}</p>
        </div>
      </div>
    )
  }

  const e = state?.fieldErrors ?? {}

  return (
    <div className="min-h-screen bg-[#1A1A1A]">
      {/* Header */}
      <div className="border-b border-white/[0.06]" style={{ background: 'linear-gradient(135deg, #F26419 0%, #c44e0e 100%)' }}>
        <div className="max-w-lg mx-auto px-4 py-5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </div>
          <div>
            <div className="text-white font-black text-sm tracking-[0.12em] uppercase leading-none">TURN4</div>
            <div className="text-white/70 text-[10px] leading-none mt-0.5">{tenant.name}</div>
          </div>
        </div>
      </div>

      {/* Event banner */}
      <div className="bg-zinc-900/60 border-b border-white/[0.06]">
        <div className="max-w-lg mx-auto px-4 py-5">
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Driver Registration</p>
          <h1 className="text-xl font-black text-white leading-tight">{event.name}</h1>
          <p className="text-zinc-400 text-sm mt-1">{formatDate(event.start_date)}</p>
          {classes.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {classes.map((c) => (
                <span
                  key={c.id}
                  className="text-[10px] font-bold px-2.5 py-1 rounded-full border"
                  style={{ color: '#F26419', borderColor: 'rgba(242,100,25,0.3)', background: 'rgba(242,100,25,0.08)' }}
                >
                  {c.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Form */}
      <div className="max-w-lg mx-auto px-4 py-6">
        <form action={action} className="space-y-5">
          <input type="hidden" name="event_id" value={event.id} />

          {state?.error && (
            <div className="bg-red-950/40 border border-red-900/50 rounded-xl px-4 py-3 text-sm text-red-300">
              {state.error}
            </div>
          )}

          {/* Driver info */}
          <div>
            <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Driver Info</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                  First Name <span style={{ color: '#F26419' }}>*</span>
                </label>
                <input
                  name="first_name"
                  type="text"
                  autoComplete="given-name"
                  required
                  className={`w-full rounded-xl bg-zinc-900 border px-3.5 py-3 text-sm text-white focus:outline-none focus:ring-2 placeholder:text-zinc-600 ${e.first_name ? 'border-red-500 focus:ring-red-500/30' : 'border-white/[0.08] focus:ring-[#F26419]/30'}`}
                  placeholder="Jake"
                />
                {e.first_name && <p className="text-xs text-red-400 mt-1">{e.first_name}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                  Last Name <span style={{ color: '#F26419' }}>*</span>
                </label>
                <input
                  name="last_name"
                  type="text"
                  autoComplete="family-name"
                  required
                  className={`w-full rounded-xl bg-zinc-900 border px-3.5 py-3 text-sm text-white focus:outline-none focus:ring-2 placeholder:text-zinc-600 ${e.last_name ? 'border-red-500 focus:ring-red-500/30' : 'border-white/[0.08] focus:ring-[#F26419]/30'}`}
                  placeholder="Johnson"
                />
                {e.last_name && <p className="text-xs text-red-400 mt-1">{e.last_name}</p>}
              </div>
            </div>
          </div>

          {/* Car & Class */}
          <div>
            <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Car & Class</h2>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                  Kart Number <span style={{ color: '#F26419' }}>*</span>
                </label>
                <input
                  name="car_number"
                  type="text"
                  inputMode="numeric"
                  required
                  className={`w-full rounded-xl bg-zinc-900 border px-3.5 py-3 text-sm text-white font-mono focus:outline-none focus:ring-2 placeholder:text-zinc-600 ${e.car_number ? 'border-red-500 focus:ring-red-500/30' : 'border-white/[0.08] focus:ring-[#F26419]/30'}`}
                  placeholder="7"
                />
                {e.car_number && <p className="text-xs text-red-400 mt-1">{e.car_number}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                  Class <span style={{ color: '#F26419' }}>*</span>
                </label>
                {classes.length === 1 ? (
                  <>
                    <input type="hidden" name="event_class_id" value={classes[0].id} />
                    <div className="w-full rounded-xl bg-zinc-900/60 border border-white/[0.08] px-3.5 py-3 text-sm text-zinc-300">
                      {classes[0].name}
                    </div>
                  </>
                ) : (
                  <select
                    name="event_class_id"
                    required
                    defaultValue={classes[0]?.id ?? ''}
                    className={`w-full rounded-xl bg-zinc-900 border px-3.5 py-3 text-sm text-white focus:outline-none focus:ring-2 ${e.event_class_id ? 'border-red-500 focus:ring-red-500/30' : 'border-white/[0.08] focus:ring-[#F26419]/30'}`}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                )}
                {e.event_class_id && <p className="text-xs text-red-400 mt-1">{e.event_class_id}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Engine Type</label>
                <select
                  name="engine_type"
                  className="w-full rounded-xl bg-zinc-900 border border-white/[0.08] px-3.5 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#F26419]/30"
                >
                  <option value="">Select…</option>
                  {ENGINE_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Driver Weight <span className="text-zinc-600">(lbs)</span></label>
                <input
                  name="driver_weight"
                  type="number"
                  inputMode="numeric"
                  min={50}
                  max={400}
                  className="w-full rounded-xl bg-zinc-900 border border-white/[0.08] px-3.5 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#F26419]/30 placeholder:text-zinc-600"
                  placeholder="Optional"
                />
              </div>
            </div>
          </div>

          {/* Contact */}
          <div>
            <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Contact</h2>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">City</label>
                <input
                  name="city"
                  type="text"
                  autoComplete="address-level2"
                  className="w-full rounded-xl bg-zinc-900 border border-white/[0.08] px-3.5 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#F26419]/30 placeholder:text-zinc-600"
                  placeholder="Springfield"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">State</label>
                <input
                  name="state"
                  type="text"
                  maxLength={2}
                  autoComplete="address-level1"
                  className="w-full rounded-xl bg-zinc-900 border border-white/[0.08] px-3.5 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#F26419]/30 placeholder:text-zinc-600 uppercase"
                  placeholder="IL"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Phone</label>
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                className="w-full rounded-xl bg-zinc-900 border border-white/[0.08] px-3.5 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#F26419]/30 placeholder:text-zinc-600"
                placeholder="(555) 000-0000"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                Email <span className="text-zinc-600 font-normal normal-case">(for confirmation)</span>
              </label>
              <input
                name="email"
                type="email"
                autoComplete="email"
                className="w-full rounded-xl bg-zinc-900 border border-white/[0.08] px-3.5 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#F26419]/30 placeholder:text-zinc-600"
                placeholder="you@example.com"
              />
            </div>
          </div>

          {/* Emergency */}
          <div>
            <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Emergency Contact</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Name</label>
                <input
                  name="emergency_contact_name"
                  type="text"
                  className="w-full rounded-xl bg-zinc-900 border border-white/[0.08] px-3.5 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#F26419]/30 placeholder:text-zinc-600"
                  placeholder="Parent / Spouse"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Phone</label>
                <input
                  name="emergency_contact_phone"
                  type="tel"
                  className="w-full rounded-xl bg-zinc-900 border border-white/[0.08] px-3.5 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#F26419]/30 placeholder:text-zinc-600"
                  placeholder="(555) 000-0000"
                />
              </div>
            </div>
          </div>

          {/* Waiver & submit */}
          <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-5">
            <label className={`flex items-start gap-3 cursor-pointer ${e.waiver_agreed ? 'text-red-300' : ''}`}>
              <input
                name="waiver_agreed"
                type="checkbox"
                className="mt-0.5 w-4 h-4 rounded accent-[#F26419] flex-shrink-0"
              />
              <span className="text-sm text-zinc-300 leading-relaxed">
                I have read and agree to the track rules and liability waiver. I understand that motorsports involve risk of injury and release {tenant.name} from liability.
              </span>
            </label>
            {e.waiver_agreed && (
              <p className="text-xs text-red-400 mt-2 ml-7">{e.waiver_agreed}</p>
            )}

            <div className="mt-4 pt-4 border-t border-white/[0.06] flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-500">Entry fee</p>
                <p className="text-sm font-bold text-white">
                  {entryFee != null ? `$${entryFee.toFixed(2)}` : '$30.00'}
                  <span className="text-zinc-500 font-normal text-xs ml-1.5">— paid at the gate</span>
                </p>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={pending}
            className="w-full font-black text-white py-4 rounded-2xl text-base transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            style={{
              background: pending ? '#a0531a' : '#F26419',
              boxShadow: pending ? 'none' : '0 8px 24px rgba(242,100,25,0.35)',
            }}
          >
            {pending ? 'Registering…' : `Register for ${event.name}`}
          </button>

          <p className="text-center text-[10px] text-zinc-700 pb-4">
            Powered by TURN4 · Race management for dirt oval karts
          </p>
        </form>
      </div>
    </div>
  )
}
