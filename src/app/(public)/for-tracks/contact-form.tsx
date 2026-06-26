'use client'

import { useActionState } from 'react'
import { submitLead, type LeadState } from '@/app/actions/leads'

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA',
  'HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY',
]

const inputClass = 'w-full bg-[#111] border border-white/10 rounded-lg px-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#ff5a1f]/60 transition-colors text-sm'
const labelClass = 'block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1.5'

export function ContactForm() {
  const [state, action, pending] = useActionState<LeadState | undefined, FormData>(
    submitLead,
    undefined,
  )

  if (state?.success) {
    return (
      <div className="text-center py-16">
        <div className="text-5xl mb-4">🏁</div>
        <h3 className="text-2xl font-black text-white mb-2">{"You're on the grid."}</h3>
        <p className="text-zinc-400">{"Thanks! We'll be in touch within 24 hours."}</p>
      </div>
    )
  }

  return (
    <form action={action} className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className={labelClass}>Track Name <span className="text-[#ff5a1f]">*</span></label>
          <input name="track_name" type="text" required placeholder="The Handle Speedway" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Your Name <span className="text-[#ff5a1f]">*</span></label>
          <input name="contact_name" type="text" required placeholder="Mike Miller" className={inputClass} />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className={labelClass}>Email <span className="text-[#ff5a1f]">*</span></label>
          <input name="email" type="email" required placeholder="mike@yourtrack.com" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Phone</label>
          <input name="phone" type="tel" placeholder="(555) 000-0000" className={inputClass} />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className={labelClass}>City</label>
          <input name="city" type="text" placeholder="Westville" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>State</label>
          <select name="state" className={`${inputClass} appearance-none`}>
            <option value="">Select state…</option>
            {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className={labelClass}>Which package interests you?</label>
        <select name="package" className={`${inputClass} appearance-none`}>
          <option value="">Not sure yet</option>
          <optgroup label="── Setup (one-time) ──">
            <option value="Starter ($499 setup)">Starter — $499 setup</option>
            <option value="Pro ($999 setup)">Pro — $999 setup</option>
            <option value="Elite ($1,999 setup)">Elite — $1,999 setup</option>
          </optgroup>
          <optgroup label="── Monthly hosting ──">
            <option value="Basic hosting ($49/mo)">Basic hosting — $49/month</option>
            <option value="Pro hosting ($99/mo)">Pro hosting — $99/month</option>
            <option value="Managed (custom quote)">Managed — custom quote</option>
          </optgroup>
          <optgroup label="── Special ──">
            <option value="Founder Deal — 3 spots left">Founder Deal — 3 spots left</option>
          </optgroup>
        </select>
      </div>

      <div>
        <label className={labelClass}>Tell us about your track</label>
        <textarea
          name="message"
          rows={4}
          placeholder="How many drivers, what classes you run, when your season starts…"
          className={`${inputClass} resize-none`}
        />
      </div>

      <div>
        <label className={labelClass}>How did you hear about us?</label>
        <select name="source" className={`${inputClass} appearance-none`}>
          <option value="">Select one…</option>
          <option value="facebook">Facebook</option>
          <option value="friend">Friend / Word of mouth</option>
          <option value="another_track">Another track</option>
          <option value="google">Google</option>
          <option value="other">Other</option>
        </select>
      </div>

      {state?.error && (
        <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full font-black text-lg py-4 rounded-xl text-white transition-all hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed"
        style={{ background: 'linear-gradient(135deg, #2D5A1B, #3a7a24)', boxShadow: '0 8px 24px rgba(45,90,27,0.4)' }}
      >
        {pending ? 'Sending…' : "Let's Talk →"}
      </button>
    </form>
  )
}
