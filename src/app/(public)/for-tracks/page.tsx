import Link from 'next/link'
import type { Metadata } from 'next'
import { ContactForm } from './contact-form'

export const metadata: Metadata = {
  title: 'Websites for Go Kart Tracks — Turn4',
  description: 'We build fast, mobile-first websites for dirt oval kart tracks. Race schedule, results, standings, driver roster — everything in one place. Starting at $750.',
  robots: { index: false, follow: false },
}

const FEATURES = [
  {
    icon: '🏁',
    label: 'Race Schedule',
    desc: 'Full season calendar, upcoming events, and countdowns. Fans always know when the next race is.',
  },
  {
    icon: '🏆',
    label: 'Results & Standings',
    desc: 'Post results after every race night. Points standings update automatically. No manual work.',
  },
  {
    icon: '👥',
    label: 'Driver Roster',
    desc: 'Every driver with their kart number and career stats. Fans can follow their favorites.',
  },
  {
    icon: '📱',
    label: 'Mobile First',
    desc: "Looks great on every phone. Built for fans watching from the stands, not a desktop at home.",
  },
  {
    icon: '⚡',
    label: 'Fast & Professional',
    desc: 'Loads in under one second. Looks like a real operation — because you are one.',
  },
  {
    icon: '🔗',
    label: 'Powered by Turn4',
    desc: 'Live results update automatically after race night. No manual uploads. No extra logins.',
  },
]

const STEPS = [
  {
    number: '01',
    title: 'Tell us about your track',
    desc: 'Fill out a short form. Send us your logo, colors, schedule, and driver list. We handle the rest.',
  },
  {
    number: '02',
    title: 'We build it',
    desc: 'We design and build your site in under a week. You approve everything before it goes live.',
  },
  {
    number: '03',
    title: 'You go live',
    desc: 'We deploy to your domain. Your track is online and looking professional.',
  },
  {
    number: '04',
    title: 'Results update automatically',
    desc: 'Connect Turn4 and your results post automatically after every race night. Zero extra work.',
  },
]

const FAQS = [
  {
    q: 'Do I need to know anything about websites?',
    a: 'Not at all. You send us your info, we build everything, you approve it. Done.',
  },
  {
    q: 'What if I already have a domain?',
    a: 'We deploy directly to your existing domain. No need to change anything.',
  },
  {
    q: "What if I don't have a domain?",
    a: "We can help you get one. Usually costs about $15/year.",
  },
  {
    q: 'How do results update automatically?',
    a: 'We connect your website to Turn4. When you post results on race night they appear on your website instantly.',
  },
  {
    q: 'Can I update the site myself after it\'s built?',
    a: 'Yes — through your Turn4 dashboard you can update your schedule, post results, and manage your driver roster anytime.',
  },
  {
    q: 'What if I want changes after launch?',
    a: 'We include free revisions for 30 days after launch.',
  },
]

const INCLUDED = [
  'Custom design in your track\'s colors',
  'Race schedule and event pages',
  'Results and standings (powered by Turn4)',
  'Driver roster with kart numbers',
  'Mobile optimized',
  'Deployed on your own domain',
  'Delivered in 7 days or less',
  'Free revisions until you love it',
]

export default function ForTracksPage() {
  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#1A1A1A]/95 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="/">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://boycaubsdmyptpitutkg.supabase.co/storage/v1/object/public/Brand/turn4-logo.png"
              alt="Turn4"
              className="h-8 w-auto"
            />
          </a>
          <a
            href="#contact"
            className="font-black text-sm px-5 py-2.5 rounded-lg text-white transition-all hover:brightness-110"
            style={{ background: '#E8651A' }}
          >
            Get Started — $750
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-20 pb-16 px-6 relative overflow-hidden">
        {/* diagonal stripe accent */}
        <div
          className="absolute inset-0 opacity-[0.025] pointer-events-none"
          style={{
            backgroundImage: 'repeating-linear-gradient(135deg, #E8651A 0px, #E8651A 2px, transparent 2px, transparent 40px)',
          }}
        />
        <div className="max-w-4xl mx-auto text-center relative">
          <div className="inline-flex items-center gap-2 bg-[#E8651A]/10 border border-[#E8651A]/20 rounded-full px-4 py-1.5 text-xs font-bold text-[#E8651A] uppercase tracking-widest mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E8651A]" />
            Web Design for Dirt Oval Kart Tracks
          </div>
          <h1
            className="font-display text-[clamp(2.5rem,9vw,6rem)] leading-[0.95] uppercase mb-6"
            style={{ color: '#F5F0E8' }}
          >
            Your Track Deserves a Website That Looks as Good as{' '}
            <span style={{ color: '#E8651A' }}>Race Night Feels.</span>
          </h1>
          <p className="text-lg text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            We build fast, mobile-first websites for dirt oval kart tracks. Schedule, results,
            standings, driver roster — everything in one place.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href="#contact"
              className="w-full sm:w-auto text-center font-black text-lg px-8 py-4 rounded-xl text-white transition-all hover:brightness-110"
              style={{ background: 'linear-gradient(135deg, #E8651A, #b82d24)', boxShadow: '0 8px 24px rgba(232,101,26,0.4)' }}
            >
              Get Your Track Online — $750
            </a>
            <a
              href="#example"
              className="w-full sm:w-auto text-center font-semibold text-sm px-6 py-4 rounded-xl border border-white/10 text-zinc-300 hover:border-white/20 hover:text-white transition-all"
            >
              See an Example →
            </a>
          </div>
        </div>
      </section>

      {/* Checkered divider */}
      <div className="checkered-divider" />

      {/* What You Get */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2 text-center">What You Get</p>
          <h2 className="font-display text-[clamp(2rem,6vw,3.5rem)] uppercase text-center mb-3" style={{ color: '#F5F0E8' }}>
            Everything Your Track Needs Online
          </h2>
          <p className="text-zinc-500 text-sm text-center mb-12 max-w-xl mx-auto">
            One site. One link. Share it with your drivers, fans, and sponsors.
          </p>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {FEATURES.map(f => (
              <div
                key={f.label}
                className="bg-[#2D2D2D]/60 border border-white/[0.06] rounded-2xl p-6 hover:border-[#E8651A]/25 transition-colors"
              >
                <div className="text-3xl mb-3">{f.icon}</div>
                <h3 className="font-black text-white mb-2">{f.label}</h3>
                <p className="text-sm text-zinc-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Checkered divider */}
      <div className="checkered-divider" />

      {/* Example Sites */}
      <section id="example" className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2 text-center">Live Example</p>
          <h2 className="font-display text-[clamp(2rem,6vw,3.5rem)] uppercase text-center mb-12" style={{ color: '#F5F0E8' }}>
            See What We Build
          </h2>

          <div className="bg-[#2D2D2D]/60 border border-[#F26419]/20 rounded-2xl p-8 md:p-10">
            <div className="flex flex-col md:flex-row gap-8 items-start">
              <div className="flex-1">
                <div
                  className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 mb-4 text-xs font-bold uppercase tracking-widest"
                  style={{ background: 'rgba(242,100,25,0.15)', color: '#F26419', border: '1px solid rgba(242,100,25,0.3)' }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F26419]" />
                  Live Site
                </div>
                <h3 className="text-3xl font-black text-white mb-1">The Handle</h3>
                <p className="text-zinc-500 text-sm mb-4">YardKartz — Westville, Indiana</p>
                <p className="text-zinc-400 text-sm leading-relaxed mb-6">
                  1/8 mile dirt oval. Handle Stock Predator class. Race Director Mad Mike Miller
                  runs Saturday night points races all season. Fans check results, standings, and
                  the schedule right from their phones at the track.
                </p>
                <div className="grid grid-cols-3 gap-4 mb-8">
                  <div>
                    <p className="text-2xl font-black text-white">23</p>
                    <p className="text-xs text-zinc-600">Drivers</p>
                  </div>
                  <div>
                    <p className="text-2xl font-black" style={{ color: '#F5C518' }}>8</p>
                    <p className="text-xs text-zinc-600">Race nights</p>
                  </div>
                  <div>
                    <p className="text-2xl font-black text-white">1</p>
                    <p className="text-xs text-zinc-600">Season</p>
                  </div>
                </div>
                <a
                  href="/the-handle"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-bold text-sm px-5 py-3 rounded-lg border border-white/10 text-zinc-300 hover:text-white hover:border-white/20 transition-all"
                >
                  View Live Site →
                </a>
              </div>

              {/* Preview mock */}
              <div className="w-full md:w-72 flex-shrink-0">
                <div
                  className="rounded-xl overflow-hidden border border-white/10"
                  style={{ background: '#111' }}
                >
                  <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/[0.06]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#CC2222]/60" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F5C518]/60" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2D5A1B]/60" />
                    <span className="ml-2 text-[10px] text-zinc-600 font-mono">turn4.live/the-handle</span>
                  </div>
                  <div className="p-4 space-y-3">
                    <div
                      className="h-10 rounded-lg flex items-center px-3"
                      style={{ background: 'rgba(242,100,25,0.15)', border: '1px solid rgba(242,100,25,0.2)' }}
                    >
                      <div className="w-4 h-4 rounded bg-[#F26419] mr-2 flex-shrink-0" />
                      <div>
                        <p className="text-[10px] font-black text-white leading-none">THE HANDLE</p>
                        <p className="text-[9px] text-zinc-500">Westville, IN · Dirt Oval</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {['Schedule', 'Results', 'Standings'].map(t => (
                        <div key={t} className="bg-white/[0.04] rounded-md py-2 text-center">
                          <p className="text-[9px] text-zinc-400 font-bold">{t}</p>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1.5">
                      {[['#7', 'N. McKim', '127 pts'], ['#14', 'J. Smith', '118 pts'], ['#22', 'T. Jones', '104 pts']].map(([num, name, pts]) => (
                        <div key={num} className="flex items-center gap-2 bg-white/[0.03] rounded-md px-2 py-1.5">
                          <span className="text-[10px] font-black text-[#F26419] w-6">{num}</span>
                          <span className="text-[10px] text-zinc-400 flex-1">{name}</span>
                          <span className="text-[10px] font-bold" style={{ color: '#F5C518' }}>{pts}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-zinc-600 text-center mt-3 italic">
                  This is what your track could look like.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Checkered divider */}
      <div className="checkered-divider" />

      {/* Pricing */}
      <section className="py-20 px-6">
        <div className="max-w-2xl mx-auto">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2 text-center">Pricing</p>
          <h2 className="font-display text-[clamp(2rem,6vw,3.5rem)] uppercase text-center mb-12" style={{ color: '#F5F0E8' }}>
            Simple Pricing. No Surprises.
          </h2>

          <div
            className="rounded-2xl p-8 md:p-10 border-2"
            style={{ background: '#2D2D2D', borderColor: 'rgba(232,101,26,0.3)' }}
          >
            <div className="text-center mb-8">
              <p
                className="font-display text-8xl leading-none"
                style={{ color: '#F5C518' }}
              >
                $750
              </p>
              <p className="text-zinc-400 mt-2 text-sm">One-time. No subscription. No surprises.</p>
            </div>

            <div className="space-y-3 mb-8">
              {INCLUDED.map(item => (
                <div key={item} className="flex items-start gap-3">
                  <span className="text-[#2D5A1B] font-black text-lg leading-none mt-0.5 flex-shrink-0">✓</span>
                  <p className="text-sm text-zinc-300">{item}</p>
                </div>
              ))}
            </div>

            <a
              href="#contact"
              className="w-full block text-center font-black text-lg py-4 rounded-xl text-white transition-all hover:brightness-110"
              style={{ background: 'linear-gradient(135deg, #E8651A, #b82d24)', boxShadow: '0 8px 24px rgba(232,101,26,0.3)' }}
            >
              Get Your Track Online →
            </a>

            <div className="mt-8 border-t border-white/[0.06] pt-8">
              <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Optional Add-On</p>
              <div className="flex items-start gap-3 bg-[#1A1A1A]/60 rounded-xl p-4">
                <div className="flex-1">
                  <p className="font-black text-white text-sm mb-1">
                    Turn4 Pro — <span style={{ color: '#F5C518' }}>$99/mo</span>
                  </p>
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    Race night software, live results, points calculation, driver registration.
                    Most tracks pair the website with Turn4 so results update automatically after every race night.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Checkered divider */}
      <div className="checkered-divider" />

      {/* How It Works */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2 text-center">Process</p>
          <h2 className="font-display text-[clamp(2rem,6vw,3.5rem)] uppercase text-center mb-12" style={{ color: '#F5F0E8' }}>
            Up and Running in 7 Days
          </h2>

          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-6">
            {STEPS.map((step, i) => (
              <div key={step.number} className="relative">
                {i < STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-6 left-[calc(100%_-_12px)] w-6 h-px bg-white/10 z-10" />
                )}
                <div
                  className="font-display text-5xl leading-none mb-4"
                  style={{ color: 'rgba(232,101,26,0.3)' }}
                >
                  {step.number}
                </div>
                <h3 className="font-black text-white text-sm mb-2">{step.title}</h3>
                <p className="text-xs text-zinc-500 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Checkered divider */}
      <div className="checkered-divider" />

      {/* FAQ */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2 text-center">FAQ</p>
          <h2 className="font-display text-[clamp(2rem,6vw,3.5rem)] uppercase text-center mb-12" style={{ color: '#F5F0E8' }}>
            Common Questions
          </h2>

          <div className="space-y-4">
            {FAQS.map(faq => (
              <div
                key={faq.q}
                className="bg-[#2D2D2D]/60 border border-white/[0.06] rounded-xl p-6 hover:border-white/10 transition-colors"
              >
                <p className="font-black text-white mb-2 text-sm">{faq.q}</p>
                <p className="text-sm text-zinc-400 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Checkered divider */}
      <div className="checkered-divider" />

      {/* Contact */}
      <section id="contact" className="py-20 px-6">
        <div className="max-w-2xl mx-auto">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2 text-center">Get Started</p>
          <h2 className="font-display text-[clamp(2rem,6vw,3.5rem)] uppercase text-center mb-3" style={{ color: '#F5F0E8' }}>
            {"Let's Get Your Track Online"}
          </h2>
          <p className="text-zinc-500 text-sm text-center mb-10">
            Fill this out and we&rsquo;ll reach out within 24 hours.
          </p>

          <div className="bg-[#2D2D2D]/60 border border-white/[0.06] rounded-2xl p-8">
            <ContactForm />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.05] py-8 px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-zinc-700">
          <span>
            Built by{' '}
            <a href="/" className="font-bold text-[#E8651A] hover:brightness-110 transition-colors">Turn4</a>
            {' '}—{' '}
            <a href="/" className="hover:text-zinc-400 transition-colors">turn4.live</a>
          </span>
          <span>
            Questions?{' '}
            <a href="mailto:nolan@turn4.live" className="hover:text-zinc-400 transition-colors">
              nolan@turn4.live
            </a>
          </span>
        </div>
      </footer>

    </div>
  )
}
