'use client'

import { useState, useTransition } from 'react'
import { ClassForm } from './class-form'
import { toggleClassStatus, deleteClass } from '@/app/actions/classes'

interface ClassData {
  id: string
  name: string
  short_name: string | null
  color: string | null
  sort_order: number | null
  description: string | null
  status: string
}

interface Props {
  classes: ClassData[]
}

export function ClassesClient({ classes: initialClasses }: Props) {
  const [classes, setClasses] = useState<ClassData[]>(initialClasses)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<ClassData | null>(null)
  const [pending, startTransition] = useTransition()
  const [actionError, setActionError] = useState<string | null>(null)

  function openAdd() { setEditing(null); setShowForm(true) }
  function openEdit(cls: ClassData) { setEditing(cls); setShowForm(true) }
  function closeForm() { setShowForm(false); setEditing(null) }

  function handleToggle(cls: ClassData) {
    const next = cls.status === 'active' ? 'inactive' : 'active'
    setActionError(null)
    startTransition(async () => {
      const result = await toggleClassStatus(cls.id, next)
      if (result.error) {
        setActionError(result.error)
      } else {
        setClasses(prev => prev.map(c => c.id === cls.id ? { ...c, status: next } : c))
      }
    })
  }

  function handleDelete(cls: ClassData) {
    if (!confirm(`Delete class "${cls.name}"? This cannot be undone.`)) return
    setActionError(null)
    startTransition(async () => {
      const result = await deleteClass(cls.id)
      if (result.error) {
        setActionError(result.error)
      } else {
        setClasses(prev => prev.filter(c => c.id !== cls.id))
      }
    })
  }

  return (
    <>
      <div className="p-8 max-w-5xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-black text-white">Classes</h1>
            <p className="text-zinc-500 mt-1 text-sm">
              Racing classes for your track — each has its own heats, points, and payouts.
            </p>
          </div>
          <button
            onClick={openAdd}
            className="rounded-xl text-white font-bold px-4 py-2.5 text-sm transition-colors hover:brightness-110 flex items-center gap-2"
            style={{ background: '#E8651A' }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Class
          </button>
        </div>

        {actionError && (
          <div className="mb-4 px-4 py-3 bg-red-950/30 border border-red-900/30 rounded-xl text-sm text-red-400">
            {actionError}
          </div>
        )}

        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
          {classes.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-zinc-600 text-sm">No classes configured yet.</p>
              <p className="text-zinc-700 text-xs mt-2">
                Common classes: Kid Kart · Clone/LO206 · Sportsman · Junior · Senior · Open
              </p>
              <button
                onClick={openAdd}
                className="mt-5 inline-flex items-center gap-2 rounded-xl text-white font-bold px-5 py-2.5 text-sm"
                style={{ background: '#E8651A' }}
              >
                Add Your First Class
              </button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">Class</th>
                  <th className="text-left px-4 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest hidden sm:table-cell">Abbr</th>
                  <th className="text-left px-4 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest hidden md:table-cell">Order</th>
                  <th className="text-left px-4 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">Status</th>
                  <th className="px-4 py-3 w-32" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {classes.map(cls => {
                  const color = cls.color ?? '#E8651A'
                  return (
                    <tr key={cls.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-3 h-8 rounded-sm flex-shrink-0"
                            style={{ background: color }}
                          />
                          <div>
                            <p className="text-white font-semibold">{cls.name}</p>
                            {cls.description && (
                              <p className="text-xs text-zinc-600 mt-0.5">{cls.description}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 hidden sm:table-cell">
                        <span
                          className="inline-flex items-center justify-center min-w-[2.5rem] px-2 py-0.5 rounded text-xs font-black border"
                          style={{ color, borderColor: `${color}40`, backgroundColor: `${color}12` }}
                        >
                          {cls.short_name ?? cls.name.slice(0, 4)}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-zinc-500 tabular-nums hidden md:table-cell">
                        {cls.sort_order ?? 0}
                      </td>
                      <td className="px-4 py-4">
                        <button
                          onClick={() => handleToggle(cls)}
                          disabled={pending}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition-colors disabled:opacity-50 ${
                            cls.status === 'active'
                              ? 'bg-green-950/60 text-green-400 border-green-900/40 hover:bg-green-950/80'
                              : 'bg-zinc-800 text-zinc-500 border-zinc-700 hover:bg-zinc-700'
                          }`}
                        >
                          {cls.status}
                        </button>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            onClick={() => openEdit(cls)}
                            className="text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-lg transition-colors border border-zinc-700"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(cls)}
                            disabled={pending}
                            className="text-xs text-zinc-600 hover:text-red-400 transition-colors px-2 py-1.5 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showForm && (
        <ClassForm cls={editing ?? undefined} onClose={closeForm} />
      )}
    </>
  )
}
