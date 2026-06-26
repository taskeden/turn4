'use client'

import { useState, useEffect } from 'react'
import { createTrack } from '@/app/actions/onboarding'
import { S2Account } from './steps/s2-account'
import { S3Track } from './steps/s3-track'
import { S4Format } from './steps/s4-format'
import { S5Classes } from './steps/s5-classes'
import { S6Event } from './steps/s6-event'
import { S7Review } from './steps/s7-review'
import type { RaceFormat } from '@/lib/race-format'
import { DEFAULT_RACE_FORMAT } from '@/lib/race-format'

export type { RaceFormat }

export interface AccountData {
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
  phone: string
  role: string
}

export interface TrackData {
  name: string
  nickname: string
  city: string
  state: string
  surface: string
  length: string
  primaryColor: string
  logoUrl: string
  websiteUrl: string
  slug: string
}

export interface FormatData {
  raceFormat: RaceFormat
  invertOption: string
  invertCustom: number
  hasPointsSeason: boolean
  hasFinancialTracking: boolean
}

export interface ClassRow {
  localId: string
  name: string
  shortName: string
  color: string
}

export interface FirstEventData {
  skip: boolean
  name: string
  date: string
  entryFee: string
  featureLaps: string
  selectedLocalIds: string[]
}

export interface WizardState {
  step: number
  userId: string | null
  account: AccountData
  track: TrackData
  format: FormatData
  classes: ClassRow[]
  firstEvent: FirstEventData
}

const DEFAULT_FORMAT: FormatData = {
  raceFormat: DEFAULT_RACE_FORMAT,
  invertOption: 'none',
  invertCustom: 6,
  hasPointsSeason: true,
  hasFinancialTracking: false,
}

const INITIAL_STATE: WizardState = {
  step: 1,
  userId: null,
  account: { firstName: '', lastName: '', email: '', password: '', confirmPassword: '', phone: '', role: 'track_owner' },
  track: {
    name: '',
    nickname: '',
    city: '',
    state: 'IN',
    surface: 'dirt',
    length: '',
    primaryColor: '#ff5a1f',
    logoUrl: '',
    websiteUrl: '',
    slug: '',
  },
  format: DEFAULT_FORMAT,
  classes: [
    { localId: '1', name: 'Kid Kart', shortName: 'KID', color: '#6366f1' },
    { localId: '2', name: 'Box Stock Predator', shortName: 'BSP', color: '#f59e0b' },
    { localId: '3', name: 'Clone / LO206', shortName: 'LO206', color: '#10b981' },
    { localId: '4', name: 'Sportsman', shortName: 'SPORT', color: '#3b82f6' },
  ],
  firstEvent: {
    skip: true,
    name: '',
    date: '',
    entryFee: '',
    featureLaps: '',
    selectedLocalIds: [],
  },
}

const TOTAL_STEPS = 6
const LS_KEY = 'turn4_onboarding_draft'

export function Wizard() {
  const [state, setState] = useState<WizardState>(INITIAL_STATE)
  const [launching, setLaunching] = useState(false)
  const [launchError, setLaunchError] = useState<string | null>(null)
  const [launchResult, setLaunchResult] = useState<{ slug: string } | null>(null)
  const [hydrated, setHydrated] = useState(false)
  const [showResumeBanner, setShowResumeBanner] = useState(false)
  const [savedDraft, setSavedDraft] = useState<Partial<WizardState> | null>(null)

  // On mount: check for saved draft
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WizardState>
        if (parsed.account?.email || parsed.track?.name) {
          setSavedDraft(parsed)
          setShowResumeBanner(true)
        }
      }
    } catch {}
    setHydrated(true)
  }, [])

  // Save draft on every state change (passwords never stored)
  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        ...state,
        account: { ...state.account, password: '', confirmPassword: '' },
        userId: null,
      }))
    } catch {}
  }, [state, hydrated])

  function handleContinueDraft() {
    if (!savedDraft) return
    setState(prev => ({
      ...prev,
      ...savedDraft,
      account: {
        ...INITIAL_STATE.account,
        ...(savedDraft.account ?? {}),
        password: '',
        confirmPassword: '',
      },
      format: savedDraft.format?.raceFormat ? savedDraft.format : DEFAULT_FORMAT,
    }))
    setShowResumeBanner(false)
  }

  function handleStartFresh() {
    localStorage.removeItem(LS_KEY)
    setState(INITIAL_STATE)
    setShowResumeBanner(false)
    setSavedDraft(null)
  }

  function upd<K extends keyof WizardState>(key: K, val: WizardState[K]) {
    setState(prev => ({ ...prev, [key]: val }))
  }

  function goNext() {
    setState(prev => ({ ...prev, step: Math.min(prev.step + 1, TOTAL_STEPS) }))
  }

  function goBack() {
    setState(prev => ({ ...prev, step: Math.max(prev.step - 1, 1) }))
  }

  async function handleAccountNext(): Promise<{ error?: string }> {
    setState(prev => ({ ...prev, step: 2 }))
    return {}
  }

  async function handleLaunch() {
    setLaunching(true)
    setLaunchError(null)

    const featureSession = state.format.raceFormat.sessions.find(s => s.type === 'feature')
    const selectedClassNames = state.firstEvent.selectedLocalIds
      .map(id => state.classes.find(c => c.localId === id)?.name)
      .filter((n): n is string => Boolean(n))

    const result = await createTrack({
      userId: '',
      account: state.account,
      track: state.track,
      format: state.format,
      classes: state.classes.map(c => ({ name: c.name, shortName: c.shortName, color: c.color })),
      firstEvent: {
        skip: state.firstEvent.skip,
        name: state.firstEvent.name,
        date: state.firstEvent.date,
        entryFee: state.firstEvent.entryFee,
        featureLaps: state.firstEvent.featureLaps || String(featureSession?.duration ?? 20),
        selectedClassNames,
      },
    })

    setLaunching(false)
    if (result.error) {
      setLaunchError(result.error)
      return
    }
    localStorage.removeItem(LS_KEY)
    setLaunchResult({ slug: result.slug! })
    setTimeout(() => { window.location.href = '/dashboard' }, 2500)
  }

  const accentColor = state.track.primaryColor || '#ff5a1f'

  return (
    <div style={{ '--accent': accentColor } as React.CSSProperties} className="min-h-screen bg-[#1A1A1A] text-white">
      <style>{`
        .step-enter {
          animation: stepEnter 0.2s ease-out;
        }
        @keyframes stepEnter {
          from { opacity: 0; transform: translateX(16px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>

      {/* Progress bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-zinc-800">
        <div
          className="h-full transition-all duration-500"
          style={{ width: `${(state.step / TOTAL_STEPS) * 100}%`, backgroundColor: accentColor }}
        />
      </div>

      {/* Draft resume banner */}
      {showResumeBanner && (
        <div className="fixed top-2 left-0 right-0 z-40 px-4 mt-1">
          <div className="max-w-lg mx-auto bg-zinc-900 border border-white/[0.15] rounded-xl p-4 flex items-center justify-between gap-4 shadow-2xl">
            <div className="min-w-0">
              <p className="text-sm font-black text-white">Unfinished setup</p>
              <p className="text-xs text-zinc-400 truncate">
                {savedDraft?.track?.name
                  ? `You were setting up "${savedDraft.track.name}". Continue?`
                  : 'You have an unfinished track setup. Continue where you left off?'}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                onClick={handleStartFresh}
                className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg border border-white/[0.1] transition-colors"
              >
                Start Fresh
              </button>
              <button
                onClick={handleContinueDraft}
                style={{ backgroundColor: accentColor }}
                className="text-xs text-white font-black px-3 py-1.5 rounded-lg"
              >
                Continue →
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="text-xs text-zinc-500 text-center mt-8 mb-2">
        Step {state.step} of {TOTAL_STEPS}
      </div>

      {launchResult ? (
        <div className="flex flex-col items-center justify-center min-h-screen p-8 text-center -mt-16">
          <div className="text-5xl mb-4">🏁</div>
          <h1 className="text-3xl font-black text-white mb-2">Your track is live!</h1>
          <p className="text-zinc-400 mb-2">{state.track.name} is ready to race.</p>
          <p className="text-zinc-600 text-sm mb-8">
            Public page:{' '}
            <span className="font-mono text-zinc-400">turn4.live/{launchResult.slug}</span>
          </p>
          <a
            href="/dashboard"
            style={{ backgroundColor: accentColor }}
            className="font-black px-8 py-4 rounded-xl text-white text-lg block w-full max-w-md mb-3"
          >
            Go to Dashboard →
          </a>
          <p className="text-xs text-zinc-600 mb-6">Redirecting automatically…</p>
          <div className="w-full max-w-md border border-white/[0.08] rounded-xl px-5 py-4 text-left">
            <p className="text-xs text-zinc-500 leading-relaxed">
              Want a custom website on your own domain?{' '}
              <a href="/for-tracks" className="text-zinc-400 hover:text-white transition-colors underline underline-offset-2">
                We build those too. Starting at $750 →
              </a>
            </p>
          </div>
        </div>
      ) : (
        <div key={state.step} className="step-enter">
          {state.step === 1 && (
            <S2Account
              data={state.account}
              onChange={data => upd('account', data)}
              onSubmit={handleAccountNext}
              onBack={() => {}}
              accentColor={accentColor}
            />
          )}
          {state.step === 2 && (
            <S3Track
              data={state.track}
              onChange={data => upd('track', data)}
              onNext={goNext}
              onBack={goBack}
              accentColor={accentColor}
            />
          )}
          {state.step === 3 && (
            <S4Format
              data={state.format}
              onChange={data => upd('format', data)}
              onNext={goNext}
              onBack={goBack}
              accentColor={accentColor}
            />
          )}
          {state.step === 4 && (
            <S5Classes
              classes={state.classes}
              onChange={classes => upd('classes', classes)}
              onNext={goNext}
              onBack={goBack}
              accentColor={accentColor}
            />
          )}
          {state.step === 5 && (
            <S6Event
              data={state.firstEvent}
              classes={state.classes}
              featureLaps={String(state.format.raceFormat.sessions.find(s => s.type === 'feature')?.duration ?? 20)}
              onChange={data => upd('firstEvent', data)}
              onNext={goNext}
              onBack={goBack}
              accentColor={accentColor}
            />
          )}
          {state.step === 6 && (
            <S7Review
              state={state}
              onBack={goBack}
              onLaunch={handleLaunch}
              launching={launching}
              error={launchError}
              accentColor={accentColor}
            />
          )}
        </div>
      )}
    </div>
  )
}
