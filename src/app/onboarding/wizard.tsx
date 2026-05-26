'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { signUpUser, createTrack } from '@/app/actions/onboarding'
import { S2Account } from './steps/s2-account'
import { S3Track } from './steps/s3-track'
import { S4Format } from './steps/s4-format'
import { S5Classes } from './steps/s5-classes'
import { S7Review } from './steps/s7-review'

export interface AccountData {
  firstName: string
  lastName: string
  email: string
  password: string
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

export interface SessionConfig {
  enabled: boolean
  laps: number
}

export interface FormatSessions {
  hot_laps: SessionConfig
  qualifying: SessionConfig
  heat_races: SessionConfig
  dash: SessionConfig
  semi: SessionConfig
  b_main: SessionConfig
  c_main: SessionConfig
  lcq: SessionConfig
  consolation: SessionConfig
  feature: SessionConfig
}

export interface FormatData {
  sessions: FormatSessions
  qualifyingMethod: string
  invertOption: string
  invertCustom: number
  heatTransfers: number
  bMainTransfers: number
  cMainTransfers: number
  lcqTransfers: number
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
  sessions: {
    hot_laps:    { enabled: true,  laps: 3 },
    qualifying:  { enabled: false, laps: 2 },
    heat_races:  { enabled: true,  laps: 10 },
    dash:        { enabled: false, laps: 5 },
    semi:        { enabled: false, laps: 12 },
    b_main:      { enabled: true,  laps: 12 },
    c_main:      { enabled: false, laps: 10 },
    lcq:         { enabled: false, laps: 8 },
    consolation: { enabled: false, laps: 8 },
    feature:     { enabled: true,  laps: 20 },
  },
  qualifyingMethod: 'pill_draw',
  invertOption: 'none',
  invertCustom: 6,
  heatTransfers: 6,
  bMainTransfers: 4,
  cMainTransfers: 4,
  lcqTransfers: 2,
  hasPointsSeason: true,
  hasFinancialTracking: false,
}

const INITIAL_STATE: WizardState = {
  step: 1,
  userId: null,
  account: { firstName: '', lastName: '', email: '', password: '', phone: '', role: 'track_owner' },
  track: {
    name: '',
    nickname: '',
    city: '',
    state: 'IN',
    surface: 'dirt',
    length: '',
    primaryColor: '#22C55E',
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
    featureLaps: '20',
    selectedLocalIds: [],
  },
}

const TOTAL_STEPS = 5

export function Wizard() {
  const router = useRouter()
  const [state, setState] = useState<WizardState>(INITIAL_STATE)
  const [launching, setLaunching] = useState(false)
  const [launchError, setLaunchError] = useState<string | null>(null)
  const [launchResult, setLaunchResult] = useState<{ slug: string } | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('turn4_onboarding')
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<WizardState>
        const savedUserId = parsed.userId ?? null
        setState(prev => ({
          ...prev,
          ...parsed,
          userId: savedUserId,
          step: savedUserId ? 2 : 1,
          account: {
            ...(parsed.account ?? prev.account),
            password: '',
          },
          // If saved format is old shape (no sessions), reset to defaults
          format: parsed.format?.sessions ? parsed.format : DEFAULT_FORMAT,
        }))
      }
    } catch {
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(
        'turn4_onboarding',
        JSON.stringify({
          ...state,
          account: { ...state.account, password: '' },
          userId: state.userId,
        }),
      )
    } catch {
    }
  }, [state, hydrated])

  function upd<K extends keyof WizardState>(key: K, val: WizardState[K]) {
    setState(prev => ({ ...prev, [key]: val }))
  }

  function goNext() {
    setState(prev => ({ ...prev, step: Math.min(prev.step + 1, TOTAL_STEPS) }))
  }

  function goBack() {
    setState(prev => ({ ...prev, step: Math.max(prev.step - 1, 1) }))
  }

  async function handleSignUp(): Promise<{ error?: string }> {
    const result = await signUpUser(
      state.account.email,
      state.account.password,
      state.account.firstName,
      state.account.lastName,
      state.account.phone,
      state.account.role,
    )
    if (result.error) return { error: result.error }
    setState(prev => ({ ...prev, userId: result.userId!, step: 2 }))
    return {}
  }

  async function handleLaunch() {
    if (!state.userId) {
      setLaunchError('No user session. Please go back to Step 1.')
      return
    }
    setLaunching(true)
    setLaunchError(null)
    const result = await createTrack({
      userId: state.userId,
      account: state.account,
      track: state.track,
      format: state.format,
      classes: state.classes.map(c => ({ name: c.name, shortName: c.shortName, color: c.color })),
      firstEvent: {
        skip: true,
        name: '',
        date: '',
        entryFee: '',
        featureLaps: String(state.format.sessions.feature.laps),
        selectedClassNames: [],
      },
    })
    setLaunching(false)
    if (result.error) {
      setLaunchError(result.error)
      return
    }
    localStorage.removeItem('turn4_onboarding')
    setLaunchResult({ slug: result.slug! })
    setTimeout(() => router.push('/dashboard'), 2500)
  }

  const accentColor = state.track.primaryColor || '#22C55E'

  return (
    <div style={{ '--accent': accentColor } as React.CSSProperties} className="min-h-screen bg-[#080808] text-white">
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
          <p className="text-xs text-zinc-600">Redirecting automatically…</p>
        </div>
      ) : (
        <div key={state.step} className="step-enter">
          {state.step === 1 && (
            <S2Account
              data={state.account}
              onChange={data => upd('account', data)}
              onSubmit={handleSignUp}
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
