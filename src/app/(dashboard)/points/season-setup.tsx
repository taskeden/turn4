'use client'

import { useState, useTransition } from 'react'
import { saveSeason } from '@/app/actions/points'

const DEFAULT_POINTS: Record<string, number> = {
  '1': 40, '2': 35, '3': 32, '4': 30, '5': 28,
  '6': 26, '7': 24, '8': 22, '9': 20, '10': 18,
  '11': 16, '12': 15, '13': 14, '14': 13, '15': 12,
  '16': 11, '17': 10, '18': 9, '19': 8, '20': 7,
}

interface ClassOption {
  id: string
  name: string
}

interface SeasonData {
  id: string
  name: string
  year: number
  total_rounds: number | null
  description: string | null
  classId: string | null
  points_structure: Record<string, number> | null
}

interface Props {
  classes: ClassOption[]
  existing: SeasonData | null
  year: number
}

export function SeasonSetupButton({ classes, existing, year }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-lg border border-zinc-700 text-zinc-400 hover:border-[#ff5a1f] hover:text-[#ff5a1f] transition-colors"
      >
        {existing ? 'Edit Season' : 'Set Up Season'}
      </button>
      {open && (
        <SeasonSetupModal
          classes={classes}
          existing={existing}
          year={year}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

function SeasonSetupModal({ classes, existing, year, onClose }: Props & { onClose: () => void }) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState<1 | 2>(1)

  const [name, setName] = useState(existing?.name ?? `${year} Championship`)
  const [totalRounds, setTotalRounds] = useState(String(existing?.total_rounds ?? 12))
  const [description, setDescription] = useState(existing?.description ?? '')
  const [classId, setClassId] = useState(existing?.classId ?? classes[0]?.id ?? '')
  const [pointsMap, setPointsMap] = useState<Record<string, number>>(
    existing?.points_structure ?? DEFAULT_POINTS
  )

  function updatePoint(pos: string, val: string) {
    setPointsMap(prev => ({ ...prev, [pos]: parseInt(val) || 0 }))
  }

  function handleSubmit() {
    setError(null)
    startTransition(async () => {
      const fd = new FormData()
      if (existing?.id) fd.append('series_id', existing.id)
      fd.append('name', name)
      fd.append('year', String(year))
      fd.append('total_rounds', totalRounds)
      fd.append('description', description)
      fd.append('class_id', classId)
      fd.append('points_structure', JSON.stringify(pointsMap))

      const result = await saveSeason(fd)
      if (result.error) {
        setError(result.error)
      } else {
        onClose()
      }
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <h2 className="text-lg font-black text-white">
            {existing ? 'Edit Season' : 'Set Up Season'}
          </h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-white text-xl leading-none">&times;</button>
        </div>

        <div className="flex border-b border-zinc-800">
          {(['Season Info', 'Points Scale'] as const).map((label, i) => (
            <button
              key={label}
              onClick={() => setStep((i + 1) as 1 | 2)}
              className={`flex-1 py-3 text-xs font-bold uppercase tracking-widest transition-colors ${
                step === i + 1
                  ? 'text-[#ff5a1f] border-b-2 border-[#ff5a1f]'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-4">
          {step === 1 && (
            <>
              <div>
                <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1.5">Season Name</label>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="2026 Stock Predator Championship"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#ff5a1f]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1.5">Year</label>
                  <input
                    value={year}
                    disabled
                    className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-3 py-2.5 text-zinc-400 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1.5">Total Rounds</label>
                  <input
                    type="number"
                    value={totalRounds}
                    onChange={e => setTotalRounds(e.target.value)}
                    min={1}
                    max={52}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#ff5a1f]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1.5">Racing Class</label>
                {classes.length === 0 ? (
                  <p className="text-sm text-zinc-500">No classes configured. <a href="/classes" className="text-[#ff5a1f] underline">Add a class first</a>.</p>
                ) : (
                  <select
                    value={classId}
                    onChange={e => setClassId(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#ff5a1f]"
                  >
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1.5">Description <span className="text-zinc-600 normal-case font-normal">(optional)</span></label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  rows={2}
                  placeholder="A brief description of this championship series..."
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#ff5a1f] resize-none"
                />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-xs text-zinc-500">Points awarded per finishing position. Edit any value directly.</p>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(pointsMap).map(([pos, pts]) => (
                  <div key={pos} className="flex items-center gap-2 bg-zinc-800 rounded-lg px-3 py-2">
                    <span className="text-xs font-bold text-zinc-400 w-16 shrink-0">P{pos}</span>
                    <input
                      type="number"
                      value={pts}
                      onChange={e => updatePoint(pos, e.target.value)}
                      min={0}
                      className="w-full bg-transparent text-white text-sm font-bold focus:outline-none text-right"
                    />
                    <span className="text-xs text-zinc-600 shrink-0">pts</span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setPointsMap(DEFAULT_POINTS)}
                className="text-xs text-zinc-500 hover:text-zinc-300 underline"
              >
                Reset to default scale
              </button>
            </>
          )}
        </div>

        {error && (
          <div className="mx-6 mb-3 px-3 py-2 bg-red-900/30 border border-red-700 rounded-lg text-xs text-red-400">
            {error}
          </div>
        )}

        <div className="px-6 py-4 border-t border-zinc-800 flex justify-between">
          {step === 2 ? (
            <button onClick={() => setStep(1)} className="text-sm text-zinc-400 hover:text-white">
              ← Back
            </button>
          ) : (
            <button onClick={onClose} className="text-sm text-zinc-400 hover:text-white">Cancel</button>
          )}
          {step === 1 ? (
            <button
              onClick={() => setStep(2)}
              disabled={!name || !classId}
              className="px-5 py-2 bg-[#ff5a1f] text-white text-sm font-bold rounded-lg hover:bg-[#d45a17] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next: Points Scale →
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={isPending}
              className="px-5 py-2 bg-[#ff5a1f] text-white text-sm font-bold rounded-lg hover:bg-[#d45a17] disabled:opacity-50 transition-colors"
            >
              {isPending ? 'Saving…' : existing ? 'Save Changes' : 'Create Season'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
