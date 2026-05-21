'use client'

import { useState, useActionState } from 'react'
import { createDriver } from '@/app/actions/drivers'

export function AddDriverForm() {
  const [open, setOpen] = useState(false)
  const [state, action, isPending] = useActionState(createDriver, undefined)

  if (state && !state.error && open) {
    // Success — close modal
    setOpen(false)
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-xl text-white font-bold px-4 py-2 text-sm transition-colors"
        style={{ background: '#E03A2F' }}
      >
        Add Driver
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="relative bg-zinc-900 border border-white/[0.08] rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl">
            <h2 className="text-lg font-black text-white mb-5">Add Driver</h2>
            <form action={action} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 font-semibold mb-1">First Name *</label>
                  <input
                    name="first_name"
                    type="text"
                    required
                    className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E03A2F]/50"
                    placeholder="First"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 font-semibold mb-1">Last Name *</label>
                  <input
                    name="last_name"
                    type="text"
                    required
                    className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E03A2F]/50"
                    placeholder="Last"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 font-semibold mb-1">Car Number</label>
                <input
                  name="car_number"
                  type="text"
                  className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E03A2F]/50"
                  placeholder="e.g. 7"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 font-semibold mb-1">Hometown</label>
                  <input
                    name="hometown"
                    type="text"
                    className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E03A2F]/50"
                    placeholder="City"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 font-semibold mb-1">State</label>
                  <input
                    name="state"
                    type="text"
                    maxLength={2}
                    className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E03A2F]/50"
                    placeholder="OH"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 font-semibold mb-1">Bio</label>
                <textarea
                  name="bio"
                  rows={2}
                  className="w-full bg-zinc-800 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E03A2F]/50 resize-none"
                  placeholder="Optional..."
                />
              </div>
              {state?.error && (
                <p className="text-xs text-red-400 bg-red-950/30 border border-red-900/40 rounded-lg px-3 py-2">
                  {state.error}
                </p>
              )}
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 bg-[#E03A2F] hover:bg-[#c0312a] text-white font-bold py-2.5 rounded-lg text-sm disabled:opacity-50"
                >
                  {isPending ? 'Adding…' : 'Add Driver'}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="bg-zinc-800 text-zinc-400 hover:text-white font-semibold px-4 py-2.5 rounded-lg text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
