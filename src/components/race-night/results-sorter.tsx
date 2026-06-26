'use client'

import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { restrictToVerticalAxis, restrictToParentElement } from '@dnd-kit/modifiers'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

export interface ResultRow {
  driverId: string
  name: string
  carNumber: string | null
  laps: number
  status: string
  payout?: number | null
}

interface Props {
  rows: ResultRow[]
  onChange: (rows: ResultRow[]) => void
  showPayout?: boolean
}

// Finishing-order entry by drag. The list order IS the finishing position —
// position 1 at the top. Drag the handle (or use the ▲▼ buttons) to reorder.
// No typing positions. Built with touch sensors so it works on iPhone.
export function ResultsSorter({ rows, onChange, showPayout = false }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const from = rows.findIndex(r => r.driverId === active.id)
    const to = rows.findIndex(r => r.driverId === over.id)
    if (from === -1 || to === -1) return
    onChange(arrayMove(rows, from, to))
  }

  function move(driverId: string, dir: -1 | 1) {
    const from = rows.findIndex(r => r.driverId === driverId)
    const to = from + dir
    if (to < 0 || to >= rows.length) return
    onChange(arrayMove(rows, from, to))
  }

  function updateRow(driverId: string, field: 'laps' | 'status' | 'payout', value: number | string | null) {
    onChange(rows.map(r => r.driverId === driverId ? { ...r, [field]: value } : r))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
    >
      <SortableContext items={rows.map(r => r.driverId)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {rows.map((row, idx) => (
            <SortableResultRow
              key={row.driverId}
              row={row}
              position={idx + 1}
              isFirst={idx === 0}
              isLast={idx === rows.length - 1}
              showPayout={showPayout}
              onMove={move}
              onUpdate={updateRow}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}

interface RowProps {
  row: ResultRow
  position: number
  isFirst: boolean
  isLast: boolean
  showPayout: boolean
  onMove: (driverId: string, dir: -1 | 1) => void
  onUpdate: (driverId: string, field: 'laps' | 'status' | 'payout', value: number | string | null) => void
}

function SortableResultRow({ row, position, isFirst, isLast, showPayout, onMove, onUpdate }: RowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: row.driverId })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2.5 bg-zinc-800/80 transition-shadow ${
        isDragging ? 'border-[#ff5a1f]/60 shadow-lg shadow-black/40' : 'border-white/[0.06]'
      } ${position === 1 ? 'ring-1 ring-yellow-500/30' : ''}`}
    >
      {/* Drag handle */}
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label="Drag to reorder"
        className="flex-shrink-0 text-zinc-500 hover:text-zinc-300 cursor-grab active:cursor-grabbing touch-none px-1 -ml-1"
        style={{ touchAction: 'none' }}
      >
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <circle cx="7" cy="5" r="1.5" /><circle cx="13" cy="5" r="1.5" />
          <circle cx="7" cy="10" r="1.5" /><circle cx="13" cy="10" r="1.5" />
          <circle cx="7" cy="15" r="1.5" /><circle cx="13" cy="15" r="1.5" />
        </svg>
      </button>

      {/* Finishing position (derived from order) */}
      <span className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-black ${
        position === 1 ? 'bg-yellow-500 text-black' : 'bg-zinc-900 text-zinc-300'
      }`}>
        {position}
      </span>

      {/* Driver */}
      <div className="flex-1 min-w-0">
        <span className="text-sm font-semibold text-white truncate">{row.name}</span>
        {row.carNumber && <span className="text-zinc-500 ml-2 font-mono text-xs">#{row.carNumber}</span>}
      </div>

      {/* Up / Down (bulletproof on mobile) */}
      <div className="flex flex-col flex-shrink-0">
        <button
          type="button"
          onClick={() => onMove(row.driverId, -1)}
          disabled={isFirst}
          aria-label="Move up"
          className="text-zinc-500 hover:text-white disabled:opacity-20 disabled:cursor-not-allowed leading-none p-0.5"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => onMove(row.driverId, 1)}
          disabled={isLast}
          aria-label="Move down"
          className="text-zinc-500 hover:text-white disabled:opacity-20 disabled:cursor-not-allowed leading-none p-0.5"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
          </svg>
        </button>
      </div>

      {/* Laps */}
      <input
        type="number"
        min={0}
        inputMode="numeric"
        value={row.laps}
        onChange={e => onUpdate(row.driverId, 'laps', Number(e.target.value))}
        aria-label="Laps completed"
        className="flex-shrink-0 bg-zinc-900 border border-white/[0.06] rounded px-2 py-1.5 text-xs text-white w-12 text-center"
        placeholder="Laps"
      />

      {/* Status */}
      <select
        value={row.status}
        onChange={e => onUpdate(row.driverId, 'status', e.target.value)}
        aria-label="Finish status"
        className="flex-shrink-0 bg-zinc-900 border border-white/[0.06] rounded px-1.5 py-1.5 text-xs text-white"
      >
        <option value="confirmed">Fin</option>
        <option value="dnf">DNF</option>
        <option value="dns">DNS</option>
        <option value="dq">DQ</option>
      </select>

      {/* Payout (feature only) */}
      {showPayout && (
        <div className="flex-shrink-0 flex items-center">
          <span className="text-zinc-600 text-xs">$</span>
          <input
            type="number"
            min={0}
            inputMode="decimal"
            value={row.payout ?? ''}
            onChange={e => onUpdate(row.driverId, 'payout', e.target.value ? Number(e.target.value) : null)}
            aria-label="Payout"
            className="bg-zinc-900 border border-white/[0.06] rounded px-1.5 py-1.5 text-xs text-white w-14 text-center"
            placeholder="0"
          />
        </div>
      )}
    </div>
  )
}
