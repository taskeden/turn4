'use client'

import { useRef, useState, useTransition } from 'react'
import { saveClass } from '@/app/actions/classes'

interface ClassData {
  id: string
  name: string
  short_name: string | null
  color: string | null
  sort_order: number | null
  description: string | null
}

interface Props {
  cls?: ClassData
  onClose: () => void
}

export function ClassForm({ cls, onClose }: Props) {
  const formRef = useRef<HTMLFormElement>(null)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [color, setColor] = useState(cls?.color ?? '#E8651A')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formRef.current) return
    const fd = new FormData(formRef.current)
    fd.set('color', color)
    setError(null)
    startTransition(async () => {
      const result = await saveClass(fd)
      if (result.error) {
        setError(result.error)
      } else {
        onClose()
      }
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
      <div className="w-full max-w-md bg-[#1A1A1A] border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-base font-black text-white">{cls ? 'Edit Class' : 'Add Class'}</h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} className="p-6 space-y-4">
          {cls && <input type="hidden" name="id" value={cls.id} />}

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1.5">Class Name</label>
              <input
                name="name"
                type="text"
                defaultValue={cls?.name ?? ''}
                required
                placeholder="e.g. Handle Stock Predator"
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1.5">Short Name</label>
              <input
                name="short_name"
                type="text"
                defaultValue={cls?.short_name ?? ''}
                placeholder="HSP"
                maxLength={8}
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1.5">Sort Order</label>
              <input
                name="sort_order"
                type="number"
                defaultValue={cls?.sort_order ?? 0}
                min={0}
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1.5">Class Color</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={color}
                onChange={e => setColor(e.target.value)}
                className="w-12 h-10 rounded-lg cursor-pointer border-0 bg-transparent flex-shrink-0"
              />
              <div
                className="flex-1 h-10 rounded-xl flex items-center justify-center text-sm font-black border-2"
                style={{ color, borderColor: color, background: `${color}15` }}
              >
                {(cls?.short_name || cls?.name?.slice(0, 6) || 'CLASS').toUpperCase()}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1.5">Description <span className="text-zinc-600 normal-case font-normal">(optional)</span></label>
            <input
              name="description"
              type="text"
              defaultValue={cls?.description ?? ''}
              placeholder="e.g. Stock Predator engine, 365lb minimum"
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#E8651A] placeholder:text-zinc-600"
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold py-3 text-sm hover:bg-zinc-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending}
              className="flex-1 rounded-xl text-white font-bold py-3 text-sm hover:brightness-110 disabled:opacity-50 transition-all"
              style={{ background: '#E8651A' }}
            >
              {pending ? 'Saving…' : cls ? 'Save Changes' : 'Add Class'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
