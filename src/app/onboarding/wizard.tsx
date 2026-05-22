'use client'

import { useState, useEffect } from 'react'
import { signUpUser, createTrack } from '@/app/actions/onboarding'
import { S1Welcome } from './steps/s1-welcome'
import { S2Account } from './steps/s2-account'
import { S3Track } from './steps/s3-track'
import { S4Format } from './steps/s4-format'
import { S5Classes } from './steps/s5-classes'
import { S6Event } from './steps/s6-event'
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

export interface FormatData {
  raceFormat: string
  heatLaps: string
  featureLaps: string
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
    length: '1/8',
    primaryColor: '#22C55E',
    logoUrl: '',
    websiteUrl: '',
    slug: '',
  },
  format: {
    raceFormat: 'pill_heat_bmain_feature',
    heatLaps: '8',
    featureLaps: '20',
    hasPointsSeason: true,
    hasFinancialTracking: false,
  },
  classes: [
    { localId: '1', name: 'Kid Kart', shortName: 'KID', color: '#6366f1' },
    { localId: '2', name: 'Box Stock Predator', shortName: 'BSP', color: '#f59e0b' },
    { localId: '3', name: 'Clone / LO206', shortName: 'LO206', color: '#10b981' },
    { localId: '4', name: 'Sportsman', shortName: 'SPORT', color: '#3b82f6' },
  ],
  firstEvent: {
    skip: false,
    name: 'Round 1',
    date: '',
    entryFee: '20',
    featureLaps: '20',
    selectedLocalIds: ['1', '2', '3', '4'],
  },
}

export function Wizard() {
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
          step: savedUserId ? 3 : 1,
          account: {
            ...(parsed.account ?? prev.account),
            password: '',
          },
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
    setState(prev => ({ ...prev, step: Math.min(prev.step + 1, 7) }))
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
    setState(prev => ({ ...prev, userId: result.userId!, step: 3 }))
    return {}
  }

  async function handleLaunch() {
    if (!state.userId) {
      setLaunchError('No user session. Please go back to Step 2.')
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
        skip: state.firstEvent.skip,
        name: state.firstEvent.name,
        date: state.firstEvent.date,
        entryFee: state.firstEvent.entryFee,
        featureLaps: state.firstEvent.featureLaps,
        selectedClassNames: state.classes
          .filter(c => state.firstEvent.selectedLocalIds.includes(c.localId))
          .map(c => c.name),
      },
    })
    setLaunching(false)
    if (result.error) {
      setLaunchError(result.error)
      return
    }
    setLaunchResult({ slug: result.slug! })
    localStorage.removeItem('turn4_onboarding')
  }

  return (
    <div style={{ '--accent': state.track.primaryColor } as React.CSSProperties} className="min-h-screen bg-[#080808] text-white">
      <style>{`
        .step-enter {
          animation: stepEnter 0.2s ease-out;
        }
        @keyframes stepEnter {
          from { opacity: 0; transform: translateX(16px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>

      {state.step > 1 && (
        <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-zinc-800">
          <div
            className="h-full transition-all duration-500"
            style={{ width: `${((state.step - 1) / 6) * 100}%`, backgroundColor: state.track.primaryColor }}
          />
        </div>
      )}

      {state.step > 1 && state.step < 7 && (
        <div className="text-xs text-zinc-500 text-center mt-8 mb-2">Step {state.step - 1} of 6</div>
      )}

      {launchResult ? (
        <div className="flex flex-col items-center justify-center min-h-screen p-8 text-center">
          <div className="text-5xl mb-4">🏁</div>
          <h1 className="text-3xl font-black text-white mb-2">Your track is live!</h1>
          <p className="text-zinc-400 mb-8">{state.track.name} is ready to race.</p>
          <div className="bg-zinc-900/80 border border-white/[0.08] rounded-xl p-6 mb-6 w-full max-w-md">
            <p className="text-xs text-zinc-500 mb-2">Registration link</p>
            <p className="text-sm font-mono text-white break-all">turn4.live/{launchResult.slug}/register</p>
            <button
              onClick={() => navigator.clipboard.writeText(`https://turn4.live/${launchResult.slug}/register`)}
              className="mt-3 text-xs font-bold px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 hover:text-white"
            >
              Copy Link
            </button>
          </div>
          <a
            href="/"
            style={{ backgroundColor: state.track.primaryColor }}
            className="font-black px-8 py-4 rounded-xl text-white text-lg block w-full max-w-md"
          >
            Go to Dashboard →
          </a>
        </div>
      ) : (
        <div key={state.step} className="step-enter">
          {state.step === 1 && <S1Welcome onNext={goNext} />}
          {state.step === 2 && (
            <S2Account
              data={state.account}
              onChange={data => upd('account', data)}
              onSubmit={handleSignUp}
              onBack={goBack}
              accentColor={state.track.primaryColor}
            />
          )}
          {state.step === 3 && (
            <S3Track
              data={state.track}
              onChange={data => upd('track', data)}
              onNext={goNext}
              onBack={goBack}
              accentColor={state.track.primaryColor}
            />
          )}
          {state.step === 4 && (
            <S4Format
              data={state.format}
              onChange={data => upd('format', data)}
              onNext={goNext}
              onBack={goBack}
              accentColor={state.track.primaryColor}
            />
          )}
          {state.step === 5 && (
            <S5Classes
              classes={state.classes}
              onChange={classes => upd('classes', classes)}
              onNext={goNext}
              onBack={goBack}
              accentColor={state.track.primaryColor}
            />
          )}
          {state.step === 6 && (
            <S6Event
              data={state.firstEvent}
              classes={state.classes}
              featureLaps={state.format.featureLaps}
              onChange={data => upd('firstEvent', data)}
              onNext={goNext}
              onBack={goBack}
              accentColor={state.track.primaryColor}
            />
          )}
          {state.step === 7 && (
            <S7Review
              state={state}
              onBack={goBack}
              onLaunch={handleLaunch}
              launching={launching}
              error={launchError}
              accentColor={state.track.primaryColor}
            />
          )}
        </div>
      )}
    </div>
  )
}
