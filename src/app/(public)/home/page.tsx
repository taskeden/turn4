import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Turn4 — Built for Dirt Oval Kart Racing',
  description: 'Race night software built for dirt oval kart track promoters. Pill draw, heat lineups, live scoring, points, and payouts — all in one place.',
}

const PAIN_POINTS = [
  {
    pain: 'Pill draw chaos',
    icon: '🎱',
    before: 'Numbered ping pong balls in a bag, handwritten on a whiteboard, lost before hot laps end.',
    after: 'One tap draws pills for every class simultaneously. Results print and post to your fan page instantly.',
  },
  {
    pain: 'Whiteboard lineups',
    icon: '🖊',
    before: 'You redraw the same grid three times because someone read it wrong from the other side of the pit.',
    after: 'Turn4 generates heat lineups from pill draw order and displays them on every screen at the track.',
  },
  {
    pain: 'Manual points math',
    icon: '🧮',
    before: 'Excel spreadsheet updated the next day, if you remember. Hard charger calculations done by hand.',
    after: 'Points post automatically when results are saved. Hard charger, pole bonus — all calculated instantly.',
  },
  {
    pain: 'No results history',
    icon: '📋',
    before: 'Fans ask for results from July, you search through photos of a whiteboard on your phone.',
    after: 'Every race, every result, every season — searchable, shareable, on your track\'s public page forever.',
  },
]

const FEATURES = [
  {
    label: 'Pill Draw',
    desc: 'Animated draw, printed grid, instant fan page post. The most sacred part of dirt oval racing done right.',
    icon: '🎱',
  },
  {
    label: 'Heat Lineups',
    desc: 'Automatic lineup generation from pill order. Set your transfer spots and Turn4 builds the grid.',
    icon: '📋',
  },
  {
    label: 'Live Scoring',
    desc: 'Green flag, caution, red flag controls. Lap counter. Results in real time as you call the race.',
    icon: '🏁',
  },
  {
    label: 'Tech Inspection',
    desc: '15-point safety checklist for every kart. Helmet, nerf bars, kill switch, weight — all tracked.',
    icon: '🔧',
  },
  {
    label: 'Points Standings',
    desc: 'Feature, heat, and B-main points. Pole bonus, hard charger bonus. Throwaway round support.',
    icon: '🏆',
  },
  {
    label: 'Weigh-In',
    desc: 'Top finishers go to scales. Weight recorded, pass/fail automatic, protest process tracked.',
    icon: '⚖️',
  },
  {
    label: 'Fan Page',
    desc: 'Mobile-first page fans open in the stands. Live running order, standings, schedule, results.',
    icon: '📱',
  },
  {
    label: 'Race Night Mode',
    desc: 'Full-screen control center that runs your whole night — 7 stages from gate to payout.',
    icon: '🎬',
  },
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#080808] text-white">

      {/* Nav */}
      <nav className="border-b border-white/[0.06] bg-[#080808]/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#22C55E] flex items-center justify-center">
              <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </div>
            <span className="font-black text-[15px] tracking-[0.12em]">TURN4</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm text-zinc-400 hover:text-white transition-colors">Sign In</Link>
            <Link
              href="/login"
              className="text-sm font-bold px-4 py-2 rounded-lg text-white transition-colors"
              style={{ background: '#22C55E' }}
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-20 pb-16 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-[#22C55E]/10 border border-[#22C55E]/20 rounded-full px-4 py-1.5 text-xs font-bold text-[#22C55E] uppercase tracking-widest mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
            Dirt Oval Kart Racing Software
          </div>
          <h1 className="text-5xl md:text-6xl font-black tracking-tight leading-[1.05] mb-6">
            Built for{' '}
            <span style={{ color: '#22C55E' }}>Dirt Oval</span>
            <br />Kart Racing.
          </h1>
          <p className="text-lg text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Pill draw to payout — Turn4 runs your whole race night. Built by people who've stood at a whiteboard
            at 9pm trying to remember who drew pill #7.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/login"
              className="w-full sm:w-auto text-center font-black text-lg px-8 py-4 rounded-xl text-white transition-all hover:brightness-110"
              style={{ background: 'linear-gradient(135deg, #22C55E, #b82d24)', boxShadow: '0 8px 24px rgba(224,58,47,0.4)' }}
            >
              Get Your Track on Turn4 →
            </Link>
            <Link
              href="/the-handle"
              className="w-full sm:w-auto text-center font-semibold text-sm px-6 py-4 rounded-xl border border-white/10 text-zinc-300 hover:border-white/20 hover:text-white transition-all"
            >
              See a Live Track
            </Link>
          </div>
          <p className="mt-4 text-xs text-zinc-600">Free to start. No credit card required.</p>
        </div>
      </section>

      {/* Pain points */}
      <section className="py-16 px-6 border-t border-white/[0.05]">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-xs font-bold text-zinc-600 uppercase tracking-widest text-center mb-3">Sound familiar?</h2>
          <p className="text-2xl font-black text-center text-white mb-12">Every Saturday night, the same problems.</p>
          <div className="grid md:grid-cols-2 gap-4">
            {PAIN_POINTS.map(item => (
              <div key={item.pain} className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-2xl">{item.icon}</span>
                  <h3 className="font-black text-white">{item.pain}</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <span className="text-red-500 text-sm font-bold mt-0.5 flex-shrink-0">Before</span>
                    <p className="text-sm text-zinc-500 leading-relaxed">{item.before}</p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="text-green-400 text-sm font-bold mt-0.5 flex-shrink-0">Turn4</span>
                    <p className="text-sm text-zinc-300 leading-relaxed">{item.after}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-6 border-t border-white/[0.05]">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-xs font-bold text-zinc-600 uppercase tracking-widest text-center mb-3">Everything in one place</h2>
          <p className="text-2xl font-black text-center text-white mb-12">One screen runs your whole night.</p>
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
            {FEATURES.map(f => (
              <div key={f.label} className="bg-zinc-900/50 border border-white/[0.06] rounded-xl p-5 hover:border-[#22C55E]/20 transition-colors">
                <div className="text-2xl mb-3">{f.icon}</div>
                <h3 className="font-bold text-white text-sm mb-1.5">{f.label}</h3>
                <p className="text-xs text-zinc-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Case study — The Handle */}
      <section className="py-16 px-6 border-t border-white/[0.05]">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xs font-bold text-zinc-600 uppercase tracking-widest text-center mb-12">First on Turn4</h2>
          <div className="bg-zinc-900/60 border border-[#F26419]/20 rounded-2xl p-8 md:p-10">
            <div className="flex flex-col md:flex-row md:items-start gap-6">
              <div className="flex-1">
                <div
                  className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 mb-4 text-xs font-bold uppercase tracking-widest"
                  style={{ background: 'rgba(242,100,25,0.15)', color: '#F26419', border: '1px solid rgba(242,100,25,0.3)' }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F26419]" />
                  YardKartz — The Handle
                </div>
                <h3 className="text-2xl font-black text-white mb-3">Westville, Indiana</h3>
                <p className="text-zinc-400 text-sm leading-relaxed mb-6">
                  1/8 mile dirt oval. 23 registered drivers. Two classes: Stock Predator and Limited Modified.
                  Race Director Mad Mike Miller runs Saturday night points races all season.
                  The Handle moved from a whiteboard and Excel to Turn4 for the 2026 season.
                </p>
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div>
                    <p className="text-2xl font-black text-white">23</p>
                    <p className="text-xs text-zinc-600">Drivers</p>
                  </div>
                  <div>
                    <p className="text-2xl font-black text-white">8</p>
                    <p className="text-xs text-zinc-600">Rounds in 2026</p>
                  </div>
                  <div>
                    <p className="text-2xl font-black text-white">2</p>
                    <p className="text-xs text-zinc-600">Classes</p>
                  </div>
                </div>
                <Link
                  href="/the-handle"
                  className="inline-flex items-center gap-2 text-sm font-bold transition-colors"
                  style={{ color: '#F26419' }}
                >
                  Visit The Handle's fan page →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-16 px-6 border-t border-white/[0.05]">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-xs font-bold text-zinc-600 uppercase tracking-widest text-center mb-3">Pricing</h2>
          <p className="text-2xl font-black text-center text-white mb-12">Simple. No surprises.</p>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-7">
              <h3 className="font-black text-white text-lg mb-1">Starter</h3>
              <p className="text-3xl font-black text-white mt-4 mb-1">Free</p>
              <p className="text-xs text-zinc-600 mb-6">For tracks getting started</p>
              <ul className="space-y-2 text-sm text-zinc-400 mb-6">
                {['Unlimited race nights', 'Pill draw + heat lineups', 'Results & standings', 'Public fan page', 'Up to 2 classes'].map(f => (
                  <li key={f} className="flex items-center gap-2">
                    <span className="text-green-400">✓</span>{f}
                  </li>
                ))}
              </ul>
              <Link
                href="/login"
                className="w-full block text-center font-bold py-3 rounded-xl border border-white/10 text-zinc-300 hover:border-white/20 hover:text-white transition-all text-sm"
              >
                Start Free
              </Link>
            </div>
            <div
              className="border rounded-2xl p-7 relative"
              style={{ background: 'linear-gradient(135deg, rgba(224,58,47,0.08), rgba(224,58,47,0.03))', borderColor: 'rgba(224,58,47,0.3)' }}
            >
              <div className="absolute top-4 right-4 text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full" style={{ background: '#22C55E', color: 'white' }}>
                Most tracks
              </div>
              <h3 className="font-black text-white text-lg mb-1">Pro</h3>
              <p className="text-3xl font-black text-white mt-4 mb-1">$49<span className="text-base text-zinc-500 font-normal">/mo</span></p>
              <p className="text-xs text-zinc-600 mb-6">Everything a serious track needs</p>
              <ul className="space-y-2 text-sm text-zinc-400 mb-6">
                {['Everything in Starter', 'Unlimited classes', 'Weigh-in tracking', 'Tech inspection log', 'Financials & payouts', 'Priority support'].map(f => (
                  <li key={f} className="flex items-center gap-2">
                    <span className="text-[#22C55E]">✓</span>{f}
                  </li>
                ))}
              </ul>
              <Link
                href="/login"
                className="w-full block text-center font-bold py-3 rounded-xl text-white transition-all hover:brightness-110 text-sm"
                style={{ background: '#22C55E' }}
              >
                Start Free Trial
              </Link>
            </div>
          </div>
          <p className="text-center text-xs text-zinc-600 mt-6">Questions? Email us at hello@turn4.racing</p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 px-6 border-t border-white/[0.05]">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-black text-white mb-4">Your track. Turn4.</h2>
          <p className="text-zinc-400 mb-8">Stop running race nights on whiteboards and gut feel. Give your drivers, officials, and fans the platform they deserve.</p>
          <Link
            href="/login"
            className="inline-flex items-center gap-3 font-black text-lg px-8 py-4 rounded-xl text-white transition-all hover:brightness-110"
            style={{ background: 'linear-gradient(135deg, #22C55E, #b82d24)', boxShadow: '0 8px 24px rgba(224,58,47,0.35)' }}
          >
            Get Your Track on Turn4
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/[0.05] py-8 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-[#22C55E] flex items-center justify-center">
              <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </div>
            <span className="text-xs font-black tracking-[0.12em] text-zinc-500">TURN4</span>
          </div>
          <p className="text-xs text-zinc-700">Built for dirt oval kart racing. Racing Never Stops.</p>
        </div>
      </footer>
    </div>
  )
}
