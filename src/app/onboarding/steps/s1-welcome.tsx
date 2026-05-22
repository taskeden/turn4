'use client'

interface Props {
  onNext: () => void
}

export function S1Welcome({ onNext }: Props) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-8 text-center">
      <div className="flex items-center gap-2 mb-12">
        <div className="w-8 h-8 rounded-lg bg-[#E03A2F] flex items-center justify-center">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M4 8L8 4L12 8L8 12L4 8Z" fill="white" />
          </svg>
        </div>
        <span className="text-xl font-black tracking-tight">TURN4</span>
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
            <span className="text-[#E03A2F]">✓</span> {f}
          </div>
        ))}
      </div>

      <button
        onClick={onNext}
        className="w-full max-w-sm py-4 bg-[#E03A2F] text-white font-black text-lg rounded-xl hover:bg-[#c0312a] transition-colors"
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
