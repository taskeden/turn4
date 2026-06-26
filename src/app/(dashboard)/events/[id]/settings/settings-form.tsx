'use client'

import { useState, useRef, useEffect } from 'react'
import { EventSettings, saveEventSettings } from '@/app/actions/event-settings'

interface Props {
  event: Record<string, unknown>
  eventClasses: Array<Record<string, unknown>>
  settings: EventSettings
  eventSlug: string | null
  trackSlug: string
}

function toDatetimeLocal(iso: unknown): string {
  if (!iso || typeof iso !== 'string') return ''
  try {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return ''
    const pad = (n: number) => n.toString().padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  } catch {
    return ''
  }
}

function toDateOnly(iso: unknown): string {
  if (!iso || typeof iso !== 'string') return ''
  try {
    return new Date(iso).toISOString().slice(0, 10)
  } catch {
    return ''
  }
}

const inputCls =
  'w-full bg-zinc-900 border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#ff5a1f]/40'
const labelCls = 'block text-xs font-semibold text-zinc-400 mb-1.5'

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-10 items-center rounded-full transition-colors flex-shrink-0 ${checked ? 'bg-[#ff5a1f]' : 'bg-zinc-700'}`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-1'}`}
      />
    </button>
  )
}

function Section({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: React.ReactNode
}) {
  return (
    <div id={id} className="bg-zinc-900/50 border border-white/[0.06] rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-white/[0.06]">
        <h2 className="text-sm font-bold text-white">{title}</h2>
      </div>
      <div className="p-6 space-y-4">{children}</div>
    </div>
  )
}

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
  half?: boolean
}) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
      {hint && <p className="text-[10px] text-zinc-600 mt-1">{hint}</p>}
    </div>
  )
}

export function EventSettingsForm({
  event,
  eventClasses,
  settings,
  eventSlug,
  trackSlug,
}: Props) {
  const [form, setForm] = useState({
    name: (event.name as string) ?? '',
    subtitle: settings.subtitle ?? '',
    description: (event.description as string) ?? '',
    event_type: (event.event_type as string) ?? 'points_race',
    start_date: toDatetimeLocal(event.event_date ?? event.start_date),
    round_number: settings.round_number?.toString() ?? '',
    is_public: (event.is_public as boolean) ?? false,
    featured: (event.featured as boolean) ?? false,
    hero_image_url: (event.hero_image_url as string) ?? '',
    gates_open_at: toDatetimeLocal(event.gates_open_at),
    hot_laps_at: toDatetimeLocal(event.hot_laps_at),
    racing_starts_at: toDatetimeLocal(event.racing_starts_at),
    estimated_end_at: settings.estimated_end_at
      ? toDatetimeLocal(settings.estimated_end_at)
      : '',
    spectator_price: (event.spectator_price as number)?.toString() ?? '',
    spectator_price_child: (event.spectator_price_child as number)?.toString() ?? '',
    pit_pass_price: (event.pit_pass_price as number)?.toString() ?? '',
    senior_military_price: settings.senior_military_price?.toString() ?? '',
    total_purse: (event.total_purse as number)?.toString() ?? '',
    registration_opens_at: toDatetimeLocal(event.registration_opens_at),
    registration_closes_at: toDatetimeLocal(event.registration_closes_at),
    registration_header_text: settings.registration_header_text ?? '',
    registration_message: settings.registration_message ?? '',
    registration_confirmation_message: settings.registration_confirmation_message ?? '',
    allow_walkup_registration: settings.allow_walkup_registration ?? true,
    require_emergency_contact: settings.require_emergency_contact ?? false,
    require_weight: settings.require_weight ?? false,
    require_transponder: settings.require_transponder ?? false,
    qualifying_method: settings.qualifying_method ?? 'pill_draw',
    num_heats_per_class: settings.num_heats_per_class?.toString() ?? '2',
    heat_format: settings.heat_format ?? 'all_run',
    has_bmain: settings.has_bmain ?? true,
    has_dash: settings.has_dash ?? false,
    provisional_spots: settings.provisional_spots?.toString() ?? '0',
    redraw_top_n: settings.redraw_top_n?.toString() ?? '0',
    surface_condition: (event.surface_condition as string) ?? '',
    weather_notes: (event.weather_notes as string) ?? '',
    track_prep_notes: settings.track_prep_notes ?? '',
    sanctioning_body: (event.sanctioning_body as string) ?? '',
    sanction_number: (event.sanction_number as string) ?? '',
    is_series_event: settings.is_series_event ?? false,
    series_name: settings.series_name ?? '',
    points_multiplier: settings.points_multiplier?.toString() ?? '1',
    flyer_url: (event.flyer_url as string) ?? '',
    live_stream_url: settings.live_stream_url ?? '',
    facebook_event_url: settings.facebook_event_url ?? '',
    social_share_message: settings.social_share_message ?? '',
    reminder_enabled: settings.reminder_enabled ?? false,
    reminder_hours_before: settings.reminder_hours_before?.toString() ?? '24',
    rain_out_template: settings.rain_out_template ?? '',
    custom_notification_message: settings.custom_notification_message ?? '',
  })

  const [classFees, setClassFees] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    eventClasses.forEach((ec) => {
      init[ec.id as string] = (ec.entry_fee as number)?.toString() ?? ''
    })
    return init
  })

  const [classMaxEntries, setClassMaxEntries] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    eventClasses.forEach((ec) => {
      init[ec.id as string] = (ec.max_entries as number)?.toString() ?? ''
    })
    return init
  })

  const [classConfig, setClassConfig] = useState<NonNullable<EventSettings['class_config']>>(
    () => settings.class_config ?? {},
  )

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<Date | null>(null)

  const isDirtyRef = useRef(false)

  function setDirty() {
    isDirtyRef.current = true
  }

  function upd(updates: Partial<typeof form>) {
    setForm((prev) => ({ ...prev, ...updates }))
    setDirty()
  }

  async function doSave() {
    setSaving(true)
    setSaveError(null)
    const result = await saveEventSettings({
      eventId: event.id as string,
      name: form.name,
      description: form.description,
      event_type: form.event_type,
      start_date: form.start_date,
      is_public: form.is_public,
      featured: form.featured,
      hero_image_url: form.hero_image_url,
      flyer_url: form.flyer_url,
      gates_open_at: form.gates_open_at,
      hot_laps_at: form.hot_laps_at,
      racing_starts_at: form.racing_starts_at,
      registration_opens_at: form.registration_opens_at,
      registration_closes_at: form.registration_closes_at,
      spectator_price: form.spectator_price,
      spectator_price_child: form.spectator_price_child,
      pit_pass_price: form.pit_pass_price,
      total_purse: form.total_purse,
      surface_condition: form.surface_condition,
      weather_notes: form.weather_notes,
      sanctioning_body: form.sanctioning_body,
      sanction_number: form.sanction_number,
      settings: {
        subtitle: form.subtitle || null,
        round_number: form.round_number ? parseInt(form.round_number) : null,
        estimated_end_at: form.estimated_end_at || null,
        registration_header_text: form.registration_header_text || null,
        registration_message: form.registration_message || null,
        registration_confirmation_message: form.registration_confirmation_message || null,
        allow_walkup_registration: form.allow_walkup_registration,
        require_emergency_contact: form.require_emergency_contact,
        require_weight: form.require_weight,
        require_transponder: form.require_transponder,
        qualifying_method: form.qualifying_method,
        num_heats_per_class: parseInt(form.num_heats_per_class) || 2,
        heat_format: form.heat_format,
        has_bmain: form.has_bmain,
        has_dash: form.has_dash,
        provisional_spots: parseInt(form.provisional_spots) || 0,
        redraw_top_n: parseInt(form.redraw_top_n) || 0,
        track_prep_notes: form.track_prep_notes || null,
        is_series_event: form.is_series_event,
        series_name: form.series_name || null,
        points_multiplier: parseFloat(form.points_multiplier) || 1,
        live_stream_url: form.live_stream_url || null,
        facebook_event_url: form.facebook_event_url || null,
        social_share_message: form.social_share_message || null,
        senior_military_price: form.senior_military_price
          ? parseFloat(form.senior_military_price)
          : null,
        reminder_enabled: form.reminder_enabled,
        reminder_hours_before: parseInt(form.reminder_hours_before) || 24,
        rain_out_template: form.rain_out_template || null,
        custom_notification_message: form.custom_notification_message || null,
        class_config: classConfig,
      },
      classFees,
      classMaxEntries,
    })
    setSaving(false)
    if (result.error) {
      setSaveError(result.error)
    } else {
      setSavedAt(new Date())
      isDirtyRef.current = false
    }
  }

  useEffect(() => {
    const id = setInterval(async () => {
      if (!isDirtyRef.current) return
      isDirtyRef.current = false
      await doSave()
    }, 30000)
    return () => clearInterval(id)
  }, [])

  function updateClassConfig(
    ecId: string,
    updates: Partial<NonNullable<EventSettings['class_config']>[string]>,
  ) {
    setClassConfig((prev) => ({
      ...prev,
      [ecId]: { ...prev[ecId], ...updates },
    }))
    setDirty()
  }

  function addPurseEntry(ecId: string) {
    const breakdown = classConfig[ecId]?.purse_breakdown ?? []
    updateClassConfig(ecId, {
      purse_breakdown: [...breakdown, { position: breakdown.length + 1, amount: 0 }],
    })
  }

  function removePurseEntry(ecId: string, idx: number) {
    const breakdown = (classConfig[ecId]?.purse_breakdown ?? []).filter((_, i) => i !== idx)
    updateClassConfig(ecId, { purse_breakdown: breakdown })
  }

  function updatePurseEntry(
    ecId: string,
    idx: number,
    field: 'position' | 'amount',
    value: number,
  ) {
    const breakdown = [...(classConfig[ecId]?.purse_breakdown ?? [])]
    breakdown[idx] = { ...breakdown[idx], [field]: value }
    updateClassConfig(ecId, { purse_breakdown: breakdown })
  }

  function formatDateNice(iso: string): string {
    if (!iso) return ''
    try {
      return new Date(iso).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    } catch {
      return iso
    }
  }

  function formatTime(iso: string): string {
    if (!iso) return ''
    try {
      return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    } catch {
      return ''
    }
  }

  const ordinalSuffix = (n: number) => {
    const s = ['th', 'st', 'nd', 'rd']
    const v = n % 100
    return n + (s[(v - 20) % 10] || s[v] || s[0])
  }

  return (
    <div className="space-y-6 pb-24">
      <Section id="section-1" title="Basic Info">
        <Field label="Event Name">
          <input
            className={inputCls}
            value={form.name}
            onChange={(e) => upd({ name: e.target.value })}
            placeholder="e.g. Weekly Points Race #12"
          />
        </Field>
        <Field label="Subtitle">
          <input
            className={inputCls}
            value={form.subtitle}
            onChange={(e) => upd({ subtitle: e.target.value })}
            placeholder="Optional tagline"
          />
        </Field>
        <Field label="Description" hint="Shown on public registration page">
          <textarea
            className={inputCls}
            rows={3}
            value={form.description}
            onChange={(e) => upd({ description: e.target.value })}
          />
        </Field>
        <Field label="Event Type">
          <select
            className={inputCls}
            value={form.event_type}
            onChange={(e) => upd({ event_type: e.target.value })}
          >
            <option value="points_race">Points Race</option>
            <option value="special_event">Special Event</option>
            <option value="double_header">Double Header</option>
            <option value="championship">Championship</option>
            <option value="practice">Practice</option>
            <option value="test_and_tune">Test & Tune</option>
          </select>
        </Field>
        {form.event_type === 'points_race' && (
          <Field label="Round Number">
            <input
              type="number"
              className={inputCls}
              value={form.round_number}
              onChange={(e) => upd({ round_number: e.target.value })}
              placeholder="e.g. 12"
            />
          </Field>
        )}
        <Field label="Start Date & Time">
          <input
            type="datetime-local"
            className={inputCls}
            value={form.start_date}
            onChange={(e) => upd({ start_date: e.target.value })}
          />
        </Field>
        <div className="flex items-center justify-between py-2">
          <div>
            <p className="text-sm text-white font-medium">Public event</p>
            <p className="text-xs text-zinc-500">Visible on registration page</p>
          </div>
          <Toggle checked={form.is_public} onChange={(v) => upd({ is_public: v })} />
        </div>
        <div className="flex items-center justify-between py-2">
          <div>
            <p className="text-sm text-white font-medium">Featured on Turn4 network</p>
            <p className="text-xs text-zinc-500">Highlighted in the event discovery feed</p>
          </div>
          <Toggle checked={form.featured} onChange={(v) => upd({ featured: v })} />
        </div>
        <Field label="Hero Image URL">
          <input
            className={inputCls}
            value={form.hero_image_url}
            onChange={(e) => upd({ hero_image_url: e.target.value })}
            placeholder="https://..."
          />
        </Field>
      </Section>

      <Section id="section-2" title="Schedule & Gates">
        <p className="text-xs text-zinc-500 -mt-1">
          Shown on public registration page so drivers know when to show up
        </p>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Gates Open">
            <input
              type="datetime-local"
              className={inputCls}
              value={form.gates_open_at}
              onChange={(e) => upd({ gates_open_at: e.target.value })}
            />
          </Field>
          <Field label="Hot Laps">
            <input
              type="datetime-local"
              className={inputCls}
              value={form.hot_laps_at}
              onChange={(e) => upd({ hot_laps_at: e.target.value })}
            />
          </Field>
          <Field label="Racing Starts">
            <input
              type="datetime-local"
              className={inputCls}
              value={form.racing_starts_at}
              onChange={(e) => upd({ racing_starts_at: e.target.value })}
            />
          </Field>
          <Field label="Estimated End">
            <input
              type="datetime-local"
              className={inputCls}
              value={form.estimated_end_at}
              onChange={(e) => upd({ estimated_end_at: e.target.value })}
            />
          </Field>
        </div>
      </Section>

      <Section id="section-3" title="Entry & Pricing">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Adult Admission ($)">
            <input
              type="number"
              className={inputCls}
              value={form.spectator_price}
              onChange={(e) => upd({ spectator_price: e.target.value })}
              placeholder="0"
              step="0.01"
            />
          </Field>
          <Field label="Child (under 12) ($)">
            <input
              type="number"
              className={inputCls}
              value={form.spectator_price_child}
              onChange={(e) => upd({ spectator_price_child: e.target.value })}
              placeholder="0"
              step="0.01"
            />
          </Field>
          <Field label="Pit Pass ($)">
            <input
              type="number"
              className={inputCls}
              value={form.pit_pass_price}
              onChange={(e) => upd({ pit_pass_price: e.target.value })}
              placeholder="0"
              step="0.01"
            />
          </Field>
          <Field label="Senior / Military ($)">
            <input
              type="number"
              className={inputCls}
              value={form.senior_military_price}
              onChange={(e) => upd({ senior_military_price: e.target.value })}
              placeholder="0"
              step="0.01"
            />
          </Field>
          <Field label="Total Purse ($)">
            <input
              type="number"
              className={inputCls}
              value={form.total_purse}
              onChange={(e) => upd({ total_purse: e.target.value })}
              placeholder="0"
              step="0.01"
            />
          </Field>
        </div>

        {eventClasses.length > 0 && (
          <div className="space-y-4 pt-2">
            <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Per-Class Configuration
            </p>
            {eventClasses.map((ec) => {
              const ecId = ec.id as string
              const cls = ec.classes as Record<string, unknown> | null
              const className = cls?.name as string ?? 'Unknown Class'
              const cfg = classConfig[ecId] ?? {}
              const breakdown = cfg.purse_breakdown ?? []

              return (
                <div
                  key={ecId}
                  className="bg-[#111111]/50 border border-white/[0.06] rounded-lg overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-white/[0.06]">
                    <p className="text-sm font-bold text-white">{className}</p>
                  </div>
                  <div className="p-4 space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <Field label="Entry Fee ($)">
                        <input
                          type="number"
                          className={inputCls}
                          value={classFees[ecId] ?? ''}
                          onChange={(e) => {
                            setClassFees((p) => ({ ...p, [ecId]: e.target.value }))
                            setDirty()
                          }}
                          placeholder="0"
                          step="0.01"
                        />
                      </Field>
                      <Field label="Max Entries">
                        <input
                          type="number"
                          className={inputCls}
                          value={classMaxEntries[ecId] ?? ''}
                          onChange={(e) => {
                            setClassMaxEntries((p) => ({ ...p, [ecId]: e.target.value }))
                            setDirty()
                          }}
                          placeholder="—"
                        />
                      </Field>
                      <Field label="Feature Laps">
                        <input
                          type="number"
                          className={inputCls}
                          value={cfg.feature_laps?.toString() ?? ''}
                          onChange={(e) =>
                            updateClassConfig(ecId, {
                              feature_laps: e.target.value ? parseInt(e.target.value) : null,
                            })
                          }
                          placeholder="—"
                        />
                      </Field>
                      <Field label="Heat Laps">
                        <input
                          type="number"
                          className={inputCls}
                          value={cfg.heat_laps?.toString() ?? ''}
                          onChange={(e) =>
                            updateClassConfig(ecId, {
                              heat_laps: e.target.value ? parseInt(e.target.value) : null,
                            })
                          }
                          placeholder="—"
                        />
                      </Field>
                      <Field label="B-Main Laps">
                        <input
                          type="number"
                          className={inputCls}
                          value={cfg.bmain_laps?.toString() ?? ''}
                          onChange={(e) =>
                            updateClassConfig(ecId, {
                              bmain_laps: e.target.value ? parseInt(e.target.value) : null,
                            })
                          }
                          placeholder="—"
                        />
                      </Field>
                      <Field label="Transfer from Heat">
                        <input
                          type="number"
                          className={inputCls}
                          value={cfg.transfer_from_heat?.toString() ?? ''}
                          onChange={(e) =>
                            updateClassConfig(ecId, {
                              transfer_from_heat: e.target.value
                                ? parseInt(e.target.value)
                                : null,
                            })
                          }
                          placeholder="—"
                        />
                      </Field>
                      <Field label="Transfer from B-Main">
                        <input
                          type="number"
                          className={inputCls}
                          value={cfg.transfer_from_bmain?.toString() ?? ''}
                          onChange={(e) =>
                            updateClassConfig(ecId, {
                              transfer_from_bmain: e.target.value
                                ? parseInt(e.target.value)
                                : null,
                            })
                          }
                          placeholder="—"
                        />
                      </Field>
                      <Field label="Invert Top N">
                        <input
                          type="number"
                          className={inputCls}
                          value={cfg.invert_top_n?.toString() ?? ''}
                          onChange={(e) =>
                            updateClassConfig(ecId, {
                              invert_top_n: e.target.value ? parseInt(e.target.value) : null,
                            })
                          }
                          placeholder="0"
                        />
                      </Field>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-zinc-400 mb-2">Purse Breakdown</p>
                      {breakdown.length > 0 && (
                        <div className="space-y-1.5 mb-3">
                          {breakdown.map((row, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <input
                                type="number"
                                className={`${inputCls} w-20`}
                                value={row.position}
                                onChange={(e) =>
                                  updatePurseEntry(ecId, idx, 'position', parseInt(e.target.value) || 1)
                                }
                                placeholder="#"
                              />
                              <span className="text-zinc-500 text-xs">$</span>
                              <input
                                type="number"
                                className={`${inputCls} flex-1`}
                                value={row.amount}
                                onChange={(e) =>
                                  updatePurseEntry(ecId, idx, 'amount', parseFloat(e.target.value) || 0)
                                }
                                placeholder="0"
                                step="0.01"
                              />
                              <button
                                type="button"
                                onClick={() => removePurseEntry(ecId, idx)}
                                className="text-xs text-zinc-600 hover:text-red-400 transition-colors px-2 py-1"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => addPurseEntry(ecId)}
                        className="text-xs font-semibold text-zinc-500 hover:text-white transition-colors border border-white/[0.06] rounded-lg px-3 py-1.5"
                      >
                        + Add Position
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Section>

      <Section id="section-4" title="Registration Settings">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Registration Opens">
            <input
              type="datetime-local"
              className={inputCls}
              value={form.registration_opens_at}
              onChange={(e) => upd({ registration_opens_at: e.target.value })}
            />
          </Field>
          <Field label="Registration Closes">
            <input
              type="datetime-local"
              className={inputCls}
              value={form.registration_closes_at}
              onChange={(e) => upd({ registration_closes_at: e.target.value })}
            />
          </Field>
        </div>
        <Field
          label="Registration Header Text"
          hint="Custom header shown at top of registration page"
        >
          <input
            className={inputCls}
            value={form.registration_header_text}
            onChange={(e) => upd({ registration_header_text: e.target.value })}
          />
        </Field>
        <Field label="Registration Message" hint="Custom message / special instructions for drivers">
          <textarea
            className={inputCls}
            rows={3}
            value={form.registration_message}
            onChange={(e) => upd({ registration_message: e.target.value })}
          />
        </Field>
        <Field
          label="Confirmation Message"
          hint="Message shown after driver submits"
        >
          <textarea
            className={inputCls}
            rows={3}
            value={form.registration_confirmation_message}
            onChange={(e) => upd({ registration_confirmation_message: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4 pt-2">
          <div className="flex items-center justify-between bg-[#111111]/40 rounded-lg px-4 py-3">
            <p className="text-xs font-medium text-zinc-300">Allow walk-up registration on race night</p>
            <Toggle
              checked={form.allow_walkup_registration}
              onChange={(v) => upd({ allow_walkup_registration: v })}
            />
          </div>
          <div className="flex items-center justify-between bg-[#111111]/40 rounded-lg px-4 py-3">
            <p className="text-xs font-medium text-zinc-300">Require emergency contact</p>
            <Toggle
              checked={form.require_emergency_contact}
              onChange={(v) => upd({ require_emergency_contact: v })}
            />
          </div>
          <div className="flex items-center justify-between bg-[#111111]/40 rounded-lg px-4 py-3">
            <p className="text-xs font-medium text-zinc-300">Require driver weight</p>
            <Toggle
              checked={form.require_weight}
              onChange={(v) => upd({ require_weight: v })}
            />
          </div>
          <div className="flex items-center justify-between bg-[#111111]/40 rounded-lg px-4 py-3">
            <p className="text-xs font-medium text-zinc-300">Require transponder ID</p>
            <Toggle
              checked={form.require_transponder}
              onChange={(v) => upd({ require_transponder: v })}
            />
          </div>
        </div>
      </Section>

      <Section id="section-5" title="Race Format">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Qualifying Method">
            <select
              className={inputCls}
              value={form.qualifying_method}
              onChange={(e) => upd({ qualifying_method: e.target.value })}
            >
              <option value="pill_draw">Pill Draw</option>
              <option value="time_trials">Time Trials</option>
              <option value="points_order">Points Order</option>
              <option value="owner_points">Owner Points</option>
            </select>
          </Field>
          <Field label="Heats Per Class">
            <input
              type="number"
              className={inputCls}
              value={form.num_heats_per_class}
              onChange={(e) => upd({ num_heats_per_class: e.target.value })}
              min="1"
            />
          </Field>
          <Field label="Heat Format">
            <select
              className={inputCls}
              value={form.heat_format}
              onChange={(e) => upd({ heat_format: e.target.value })}
            >
              <option value="all_run">All Run</option>
              <option value="split_groups">Split Groups</option>
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center justify-between bg-[#111111]/40 rounded-lg px-4 py-3">
            <p className="text-xs font-medium text-zinc-300">B-Main</p>
            <Toggle checked={form.has_bmain} onChange={(v) => upd({ has_bmain: v })} />
          </div>
          <div className="flex items-center justify-between bg-[#111111]/40 rounded-lg px-4 py-3">
            <p className="text-xs font-medium text-zinc-300">Dash</p>
            <Toggle checked={form.has_dash} onChange={(v) => upd({ has_dash: v })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Provisional Spots" hint="Points leaders who miss the feature">
            <input
              type="number"
              className={inputCls}
              value={form.provisional_spots}
              onChange={(e) => upd({ provisional_spots: e.target.value })}
              min="0"
            />
          </Field>
          <Field label="Redraw Top N" hint="0 = no redraw">
            <input
              type="number"
              className={inputCls}
              value={form.redraw_top_n}
              onChange={(e) => upd({ redraw_top_n: e.target.value })}
              min="0"
            />
          </Field>
        </div>
      </Section>

      <Section id="section-6" title="Track & Conditions">
        <Field label="Surface Condition">
          <select
            className={inputCls}
            value={form.surface_condition}
            onChange={(e) => upd({ surface_condition: e.target.value })}
          >
            <option value="">Select...</option>
            <option value="Tacky">Tacky</option>
            <option value="Dry Slick">Dry Slick</option>
            <option value="Wet">Wet</option>
            <option value="Heavy">Heavy</option>
            <option value="Unknown">Unknown</option>
          </select>
        </Field>
        <Field label="Weather Notes">
          <input
            className={inputCls}
            value={form.weather_notes}
            onChange={(e) => upd({ weather_notes: e.target.value })}
            placeholder="e.g. Partly cloudy, 72°F"
          />
        </Field>
        <Field label="Track Prep Notes" hint="Internal — not shown publicly">
          <textarea
            className={inputCls}
            rows={3}
            value={form.track_prep_notes}
            onChange={(e) => upd({ track_prep_notes: e.target.value })}
          />
        </Field>
      </Section>

      <Section id="section-7" title="Sanctions & Series">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Sanctioning Body">
            <select
              className={inputCls}
              value={form.sanctioning_body}
              onChange={(e) => upd({ sanctioning_body: e.target.value })}
            >
              <option value="">None</option>
              <option value="WISSOTA">WISSOTA</option>
              <option value="IMCA">IMCA</option>
              <option value="UMP">UMP</option>
              <option value="WKA">WKA</option>
              <option value="IKF">IKF</option>
              <option value="Other">Other</option>
            </select>
          </Field>
          <Field label="Sanction Number">
            <input
              className={inputCls}
              value={form.sanction_number}
              onChange={(e) => upd({ sanction_number: e.target.value })}
              placeholder="e.g. 2024-0123"
            />
          </Field>
        </div>
        <div className="flex items-center justify-between bg-[#111111]/40 rounded-lg px-4 py-3">
          <p className="text-sm font-medium text-zinc-300">Series Event</p>
          <Toggle
            checked={form.is_series_event}
            onChange={(v) => upd({ is_series_event: v })}
          />
        </div>
        {form.is_series_event && (
          <Field label="Series Name">
            <input
              className={inputCls}
              value={form.series_name}
              onChange={(e) => upd({ series_name: e.target.value })}
              placeholder="e.g. YardKartz Championship Series"
            />
          </Field>
        )}
        <Field label="Points Multiplier" hint="e.g. 2 for double-points championship race">
          <input
            type="number"
            className={inputCls}
            value={form.points_multiplier}
            onChange={(e) => upd({ points_multiplier: e.target.value })}
            step="0.5"
            min="0"
          />
        </Field>
      </Section>

      <Section id="section-8" title="Media & Promotion">
        <Field label="Flyer URL">
          <input
            className={inputCls}
            value={form.flyer_url}
            onChange={(e) => upd({ flyer_url: e.target.value })}
            placeholder="https://..."
          />
        </Field>
        <Field label="Live Stream URL">
          <input
            className={inputCls}
            value={form.live_stream_url}
            onChange={(e) => upd({ live_stream_url: e.target.value })}
            placeholder="https://youtube.com/..."
          />
        </Field>
        <Field label="Facebook Event URL">
          <input
            className={inputCls}
            value={form.facebook_event_url}
            onChange={(e) => upd({ facebook_event_url: e.target.value })}
            placeholder="https://facebook.com/events/..."
          />
        </Field>
        <div className="flex items-center justify-between bg-[#111111]/40 rounded-lg px-4 py-3">
          <div>
            <p className="text-sm font-medium text-zinc-300">Featured on Turn4 network</p>
            <p className="text-xs text-zinc-500">Highlighted in the event discovery feed</p>
          </div>
          <Toggle checked={form.featured} onChange={(v) => upd({ featured: v })} />
        </div>
        <Field label="Social Share Message">
          <textarea
            className={inputCls}
            rows={3}
            value={form.social_share_message}
            onChange={(e) => upd({ social_share_message: e.target.value })}
            placeholder="Ready to race? Join us at The Handle for..."
          />
        </Field>
      </Section>

      <Section id="section-9" title="Notifications">
        <div className="flex items-center justify-between bg-[#111111]/40 rounded-lg px-4 py-3">
          <div>
            <p className="text-sm font-medium text-zinc-300">Enable Reminders</p>
            <p className="text-xs text-zinc-500">Send automatic reminder to registered drivers</p>
          </div>
          <Toggle
            checked={form.reminder_enabled}
            onChange={(v) => upd({ reminder_enabled: v })}
          />
        </div>
        {form.reminder_enabled && (
          <Field label="Reminder Hours Before">
            <input
              type="number"
              className={inputCls}
              value={form.reminder_hours_before}
              onChange={(e) => upd({ reminder_hours_before: e.target.value })}
              min="1"
            />
          </Field>
        )}
        <Field label="Rain-Out Template">
          <textarea
            className={inputCls}
            rows={3}
            value={form.rain_out_template}
            onChange={(e) => upd({ rain_out_template: e.target.value })}
            placeholder="Unfortunately tonight's event has been cancelled due to weather..."
          />
        </Field>
        <Field label="Custom Notification Message">
          <textarea
            className={inputCls}
            rows={3}
            value={form.custom_notification_message}
            onChange={(e) => upd({ custom_notification_message: e.target.value })}
          />
        </Field>
      </Section>

      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.06]">
          <h2 className="text-sm font-bold text-white">Registration Page Preview</h2>
        </div>
        <div className="p-6">
          <div className="bg-[#111111] border border-white/[0.06] rounded-xl p-6 space-y-5">
            <div>
              <h3 className="text-2xl font-black text-white">{form.name || 'Event Name'}</h3>
              {form.subtitle && (
                <p className="text-zinc-400 mt-1">{form.subtitle}</p>
              )}
              {form.start_date && (
                <p className="text-[#ff5a1f] text-sm font-semibold mt-2">
                  {formatDateNice(form.start_date)}
                </p>
              )}
            </div>

            {(form.gates_open_at || form.hot_laps_at || form.racing_starts_at) && (
              <div className="border-t border-white/[0.06] pt-4">
                <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">Schedule</p>
                <div className="space-y-1.5">
                  {form.gates_open_at && (
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">Gates Open</span>
                      <span className="text-white font-medium">{formatTime(form.gates_open_at)}</span>
                    </div>
                  )}
                  {form.hot_laps_at && (
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">Hot Laps</span>
                      <span className="text-white font-medium">{formatTime(form.hot_laps_at)}</span>
                    </div>
                  )}
                  {form.racing_starts_at && (
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">Racing Starts</span>
                      <span className="text-white font-medium">{formatTime(form.racing_starts_at)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {eventClasses.length > 0 && (
              <div className="border-t border-white/[0.06] pt-4">
                <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">Classes</p>
                <div className="space-y-1.5">
                  {eventClasses.map((ec) => {
                    const ecId = ec.id as string
                    const cls = ec.classes as Record<string, unknown> | null
                    const fee = classFees[ecId]
                    return (
                      <div key={ecId} className="flex justify-between text-sm">
                        <span className="text-zinc-300">{cls?.name as string ?? 'Class'}</span>
                        <span className="text-white font-medium">
                          {fee ? `$${parseFloat(fee).toFixed(0)}` : '—'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {form.registration_message && (
              <div className="border-t border-white/[0.06] pt-4">
                <p className="text-sm text-zinc-400 leading-relaxed">{form.registration_message}</p>
              </div>
            )}

            <div className="border-t border-white/[0.06] pt-4">
              <div className="w-full py-3 rounded-lg bg-[#ff5a1f] text-white text-center font-bold text-sm cursor-not-allowed opacity-80">
                Register Now
              </div>
              <p className="text-center text-xs text-zinc-600 mt-2">Preview only — not interactive</p>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-52 right-0 z-40 bg-[#111111]/95 backdrop-blur border-t border-white/[0.06] px-8 py-4">
        <div className="max-w-5xl flex items-center justify-between">
          <div className="text-xs text-zinc-500">
            {saving
              ? 'Saving…'
              : savedAt
                ? `Saved ${savedAt.toLocaleTimeString()}`
                : 'Unsaved changes'}
            {saveError && <span className="text-red-400 ml-2">{saveError}</span>}
          </div>
          <div className="flex items-center gap-3">
            {eventSlug && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(
                    `${window.location.origin}/${trackSlug}/register/${eventSlug}`,
                  )
                }}
                className="text-xs font-bold px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white transition-colors"
              >
                Copy Registration Link
              </button>
            )}
            {eventSlug && (
              <a
                href={`/${trackSlug}/register/${eventSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white transition-colors"
              >
                Preview →
              </a>
            )}
            <button
              type="button"
              onClick={doSave}
              disabled={saving}
              className="font-bold px-5 py-2 rounded-lg bg-[#ff5a1f] text-white hover:bg-[#c0312a] transition-colors disabled:opacity-50 text-sm"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
