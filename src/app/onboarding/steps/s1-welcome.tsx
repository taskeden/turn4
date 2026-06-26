'use client'

interface Props {
  onNext: () => void
}

export function S1Welcome({ onNext }: Props) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-8 text-center">
      <div className="flex justify-center mb-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://boycaubsdmyptpitutkg.supabase.co/storage/v1/object/public/Brand/turn4-logo.png"
          alt="Turn4"
          className="h-12 w-auto"
        />
      </div>

      <h1 className="text-4xl font-black text-white mb-3 leading-tight">
        Get your track on Turn4
      </h1>
      <p className="text-zinc-400 text-lg mb-8 max-w-sm">
        Set up your track in under 5 minutes. No credit card required.
      </p>

      <div className="grid grid-cols-2 gap-3 mb-10 w-full max-w-sm text-left">
        {['Live results page', 'Race night management', 'Driver registration', 'Points standings'].map(f => (
          <div key={f} className="flex items-center gap-2 text-sm text-zinc-400">
            <span className="text-[#ff5a1f]">✓</span> {f}
          </div>
        ))}
      </div>

      <button
        onClick={onNext}
        className="w-full max-w-sm py-4 bg-[#ff5a1f] text-white font-black text-lg rounded-xl hover:bg-[#c0312a] transition-colors"
      >
        Get Started →
      </button>

      <p className="text-zinc-600 text-sm mt-4">
        Already have an account?{' '}
        <a href="/login" className="text-zinc-400 hover:text-white underline">Sign in</a>
      </p>
    </div>
  )
}
