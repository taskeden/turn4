'use client'

import { useState } from 'react'
import type { ClassRow } from '../wizard'

interface Props {
  classes: ClassRow[]
  onChange: (classes: ClassRow[]) => void
  onNext: () => void
  onBack: () => void
  accentColor: string
}

const SUGGESTIONS = [
  'Kid Kart',
  'Box Stock Predator',
  'Clone / LO206',
  'Sportsman',
  'Junior',
  'Senior',
  'Open / Unlimited',
  'Limited Modified',
]

const RANDOM_COLORS = [
  '#6366f1', '#f59e0b', '#10b981', '#3b82f6',
  '#ec4899', '#8b5cf6', '#f97316', '#06b6d4',
]

function randomColor(): string {
  return RANDOM_COLORS[Math.floor(Math.random() * RANDOM_COLORS.length)]
}

function autoShort(name: string): string {
  return name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 5).toUpperCase()
}

export function S5Classes({ classes, onChange, onNext, onBack, accentColor }: Props) {
  const [nextId, setNextId] = useState(100)
  const [error, setError] = useState<string | null>(null)

  function addClass(name: string, color?: string) {
    const id = String(nextId)
    setNextId(prev => prev + 1)
    onChange([
      ...classes,
      {
        localId: id,
        name,
        shortName: autoShort(name),
        color: color ?? randomColor(),
      },
    ])
  }

  function removeClass(localId: string) {
    onChange(classes.filter(c => c.localId !== localId))
  }

  function updateClass(localId: string, patch: Partial<ClassRow>) {
    onChange(
      classes.map(c => {
        if (c.localId !== localId) return c
        const updated = { ...c, ...patch }
        if (patch.name !== undefined && patch.shortName === undefined) {
          const wasAuto = !c.shortName || c.shortName === autoShort(c.name)
          if (wasAuto) updated.shortName = autoShort(patch.name)
        }
        return updated
      }),
    )
  }

  function handleNext() {
    if (classes.length === 0) {
      setError('Add at least one class to continue.')
      return
    }
    setError(null)
    onNext()
  }

  const existingNames = classes.map(c => c.name)
  const suggestions = SUGGESTIONS.filter(s => !existingNames.includes(s))

  return (
    <div className="flex items-start justify-center min-h-screen p-6 pt-16">
      <div className="w-full max-w-lg">
        <button onClick={onBack} className="text-zinc-500 hover:text-zinc-300 text-sm mb-6 flex items-center gap-1">
          ← Back
        </button>

        <h2 className="text-2xl font-black text-white mb-1">Racing classes</h2>
        <p className="text-zinc-500 text-sm mb-6">Add the classes you race. You can edit these later.</p>

        <div className="space-y-2 mb-4">
          {classes.map(cls => (
            <div key={cls.localId} className="flex items-center gap-3 p-3 bg-zinc-900 border border-white/[0.06] rounded-lg">
              <input
                type="color"
                value={cls.color}
                onChange={e => updateClass(cls.localId, { color: e.target.value })}
                className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
              />
              <input
                type="text"
                value={cls.name}
                onChange={e => updateClass(cls.localId, { name: e.target.value })}
                placeholder="Class name"
                className="flex-1 bg-transparent border-b border-white/[0.1] text-white text-sm focus:outline-none"
              />
              <input
                type="text"
                value={cls.shortName}
                onChange={e => updateClass(cls.localId, { shortName: e.target.value })}
                placeholder="Short"
                className="w-20 bg-transparent border-b border-white/[0.1] text-zinc-400 text-xs focus:outline-none"
              />
              <button
                onClick={() => removeClass(cls.localId)}
                className="text-zinc-600 hover:text-red-400 text-xs"
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={() => addClass('')}
          className="w-full py-2.5 border border-dashed border-white/[0.1] rounded-lg text-zinc-500 hover:text-zinc-300 hover:border-white/20 text-sm transition-all mb-6"
        >
          + Add Class
        </button>

        {suggestions.length > 0 && (
          <div>
            <p className="text-xs text-zinc-600 mb-2 uppercase tracking-wide">Quick add</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map(s => (
                <button
                  key={s}
                  onClick={() => addClass(s)}
                  className="text-xs px-3 py-1.5 rounded-full border border-white/[0.08] text-zinc-400 hover:text-white hover:border-white/20 transition-all"
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p className="mt-4 text-sm text-red-400 bg-red-900/20 border border-red-900/40 rounded-lg px-4 py-3">{error}</p>
        )}

        <button
          onClick={handleNext}
          style={{ backgroundColor: accentColor }}
          className="mt-8 w-full py-4 text-white font-black text-base rounded-xl"
        >
          Continue →
        </button>
      </div>
    </div>
  )
}
