import type { Metadata } from 'next'
import { ContactForm } from './contact-form'

export const metadata: Metadata = {
  title: 'Websites for Go Kart Tracks — Turn4',
  description: 'We build fast, mobile-first websites for dirt oval kart tracks. Schedule, results, standings, driver roster — live in 72 hours. Starting at $499.',
  robots: { index: false, follow: false },
}

const CHECK = <span className="text-[#4ade80] font-black text-base leading-none mt-0.5 flex-shrink-0">✓</span>

const STARTER_FEATURES = [
  'Custom branded site with your logo and colors',
  'Up to 20 drivers',
  '1 race class',
  'Live standings and points',
  'Race schedule with results',
  'Lap records page',
  'Weather + density altitude for your location',
  'Admin dashboard to manage everything yourself',
  'Mobile optimized',
  'SSL and hosting included',
  'Custom domain setup',
  'Email support',
  'Live in 72 hours',
]

const PRO_FEATURES = [
  'Everything in Starter, plus:',
  'Unlimited drivers',
  'Up to 3 race classes with separate standings',
  'NASCAR-style driver profiles with photos and bios',
  'Driver profile self-serve setup form',
  'Custom number graphic builder for each driver',
  'Video gallery (YouTube integration)',
  'Sponsor page with logos',
  'Announcements system (rain delay, cancellation, all clear)',
  'CSV results import',
  'Rulebook page',
  'Live timing embed (LapMonitor compatible)',
  'Facebook page feed on home page',
  'Priority email support',
]

const ELITE_FEATURES = [
  'Everything in Pro, plus:',
  'Up to 7 race classes with separate standings',
  'We load all your historical data',
  'We design your driver number graphics',
  'Custom feature development (one included)',
  'White glove setup — we handle everything',
  'Admin training call',
  'Phone support',
  'Dedicated account manager',
]

const UNIVERSAL_FEATURES = [
  { icon: '🌐', label: 'Free hosting on Vercel' },
  { icon: '🔒', label: 'Free SSL certificate' },
  { icon: '🔗', label: 'Custom domain setup' },
  { icon: '📱', label: 'Mobile-first design' },
  { icon: '⚡', label: 'Automatic deployments' },
  { icon: '🗄️', label: 'Real-time database' },
  { icon: '🎛️', label: 'Admin dashboard' },
  { icon: '👤', label: 'Driver profile setup links' },
  { icon: '🔄', label: 'Ongoing platform updates' },
]

const ADD_ONS = [
  { label: 'Extra race class', price: '$25/month' },
  { label: 'Driver number graphic design', price: '$25 per driver' },
  { label: 'Season recap page', price: '$150 one-time' },
  { label: 'Custom feature development', price: '$75/hour' },
  { label: 'Rush delivery (under 48 hrs)', price: '+$250' },
  { label: 'Domain registration assistance', price: '$25 one-time' },
  { label: 'Annual results archive page', price: '$50/year' },
  { label: 'Second language (Spanish etc.)', price: '$200 one-time' },
]

const STEPS = [
  {
    number: '01',
    title: 'Fill out our intake form',
    desc: 'Tell us about your track. Takes about 30 minutes.',
  },
  {
    number: '02',
    title: 'We build it',
    desc: 'We design and build your site and send you a preview within 72 hours.',
  },
  {
    number: '03',
    title: 'You approve it',
    desc: 'Review everything. We make any changes until you love it.',
  },
  {
    number: '04',
    title: 'We go live',
    desc: 'We deploy to your domain and connect everything. Done.',
  },
]

const FAQS = [
  {
    q: 'Do I need to know anything about websites?',
    a: 'Not at all. You send us your info, we build everything, you approve it.',
  },
  {
    q: 'What if I already have a domain?',
    a: 'We deploy directly to your existing domain. No need to change anything.',
  },
  {
    q: "What if I don't have a domain?",
    a: 'We can help you get one. Usually about $15/year.',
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
    a: 'Free revisions for 30 days after launch.',
  },
  {
    q: 'Is LapMonitor compatible?',
    a: 'Yes — Pro and Elite plans include a live timing embed that works with LapMonitor.',
  },
]

function FeatureList({ items, highlight }: { items: string[]; highlight?: boolean }) {
  return (
    <ul className="space-y-2.5 flex-1">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2.5">
          {item.endsWith(':') ? (
            <span className="text-xs font-black text-zinc-500 uppercase tracking-widest pt-1 w-full">{item}</span>
          ) : (
            <>
              <span className={`font-black text-sm leading-none mt-0.5 flex-shrink-0 ${highlight ? 'text-[#4ade80]' : 'text-[#4ade80]'}`}>✓</span>
              <span className="text-sm text-zinc-300 leading-relaxed">{item}</span>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}

export default function ForTracksPage() {
  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#1A1A1A]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="/">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://boycaubsdmyptpitutkg.supabase.co/storage/v1/object/public/Brand/turn4-logo.png"
              alt="Turn4"
              className="h-8 w-auto"
            />
          </a>
          <div className="flex items-center gap-3">
            <a href="#pricing" className="hidden sm:block text-xs font-bold text-zinc-400 hover:text-white transition-colors px-3 py-2">
              Pricing
            </a>
            <a href="#contact" className="font-black text-sm px-5 py-2.5 rounded-lg text-white transition-all hover:brightness-110" style={{ background: '#E8651A' }}>
              Get Started
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-20 pb-16 px-6 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.025] pointer-events-none"
          style={{ backgroundImage: 'repeating-linear-gradient(135deg, #E8651A 0px, #E8651A 2px, transparent 2px, transparent 40px)' }}
        />
        <div className="max-w-4xl mx-auto text-center relative">
          <div className="inline-flex items-center gap-2 bg-[#E8651A]/10 border border-[#E8651A]/20 rounded-full px-4 py-1.5 text-xs font-bold text-[#E8651A] uppercase tracking-widest mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E8651A]" />
            Web Design for Dirt Oval Kart Tracks
          </div>
          <h1
            className="font-display text-[clamp(2.5rem,9vw,5.5rem)] leading-[0.95] uppercase mb-6"
            style={{ color: '#F5F0E8' }}
          >
            Your Track Deserves a Website That Looks as Good as{' '}
            <span style={{ color: '#E8651A' }}>Race Night Feels.</span>
          </h1>
          <p className="text-lg text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            We build fast, mobile-first websites for dirt oval kart tracks. Schedule, results,
            standings, driver roster — everything in one place. Live in 72 hours.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href="#pricing"
              className="w-full sm:w-auto text-center font-black text-lg px-8 py-4 rounded-xl text-white transition-all hover:brightness-110"
              style={{ background: 'linear-gradient(135deg, #E8651A, #b82d24)', boxShadow: '0 8px 24px rgba(232,101,26,0.4)' }}
            >
              See Packages &amp; Pricing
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

      {/* Founder Deal Banner */}
      <section className="px-6 pb-8">
        <div className="max-w-4xl mx-auto">
          <div
            className="rounded-2xl px-7 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5"
            style={{ background: 'linear-gradient(135deg, rgba(232,101,26,0.2), rgba(184,45,36,0.15))', border: '1px solid rgba(232,101,26,0.4)' }}
          >
            <div className="flex-1">
              <p className="text-xs font-black text-[#E8651A] uppercase tracking-widest mb-1">
                🏁 Founder Deal — First 3 Customers Only
              </p>
              <p className="font-black text-white text-lg leading-snug mb-1">
                Get a Pro site at Starter price.{' '}
                <span style={{ color: '#F5C518' }}>$499 setup + $49/month.</span>
              </p>
              <p className="text-sm text-zinc-400">
                In exchange for a testimonial and permission to use your site as a demo.
                Only 3 spots available.
              </p>
            </div>
            <a
              href="#contact"
              className="flex-shrink-0 font-black text-sm px-6 py-3 rounded-xl text-white whitespace-nowrap transition-all hover:brightness-110"
              style={{ background: '#E8651A', boxShadow: '0 4px 16px rgba(232,101,26,0.4)' }}
            >
              Claim Your Spot →
            </a>
          </div>
        </div>
      </section>

      {/* Checkered divider */}
      <div className="checkered-divider" />

      {/* Setup Packages */}
      <section id="pricing" className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2 text-center">Setup Packages</p>
          <h2 className="font-display text-[clamp(2rem,6vw,3.5rem)] uppercase text-center mb-2" style={{ color: '#F5F0E8' }}>
            Build Your Track&apos;s Online Home
          </h2>
          <p className="text-zinc-500 text-sm text-center mb-12">One-time fee to build and launch your site</p>

          <div className="grid md:grid-cols-3 gap-6">

            {/* Starter */}
            <div className="bg-[#2D2D2D]/60 border border-white/[0.08] rounded-2xl p-7 flex flex-col">
              <div className="mb-6">
                <p className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-3">Starter</p>
                <p className="font-display text-6xl leading-none mb-1" style={{ color: '#F5F0E8' }}>$499</p>
                <p className="text-xs text-zinc-600">one-time setup</p>
              </div>
              <p className="text-xs text-zinc-500 mb-5 leading-relaxed">
                Best for: Backyard leagues, small private tracks, first-time track websites
              </p>
              <FeatureList items={STARTER_FEATURES} />
              <a
                href="#contact"
                className="mt-7 block text-center font-black text-sm py-3.5 rounded-xl border-2 border-white/10 text-zinc-300 hover:border-white/20 hover:text-white transition-all"
              >
                Get Started →
              </a>
            </div>

            {/* Pro */}
            <div
              className="rounded-2xl p-7 flex flex-col relative"
              style={{ background: '#2D2D2D', border: '2px solid rgba(232,101,26,0.5)', boxShadow: '0 0 40px rgba(232,101,26,0.08)' }}
            >
              <div
                className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest text-white"
                style={{ background: 'linear-gradient(135deg, #2D5A1B, #3a7a24)' }}
              >
                ⭐ Most Popular
              </div>
              <div className="mb-6 mt-2">
                <p className="text-xs font-black text-[#E8651A] uppercase tracking-widest mb-3">Pro</p>
                <p className="font-display text-6xl leading-none mb-1" style={{ color: '#F5C518' }}>$999</p>
                <p className="text-xs text-zinc-600">one-time setup</p>
              </div>
              <p className="text-xs text-zinc-500 mb-5 leading-relaxed">
                Best for: Club kart tracks, weekly racing series, established leagues
              </p>
              <FeatureList items={PRO_FEATURES} />
              <a
                href="#contact"
                className="mt-7 block text-center font-black text-sm py-3.5 rounded-xl text-white transition-all hover:brightness-110"
                style={{ background: 'linear-gradient(135deg, #E8651A, #b82d24)', boxShadow: '0 4px 16px rgba(232,101,26,0.3)' }}
              >
                Get Started →
              </a>
            </div>

            {/* Elite */}
            <div className="bg-[#2D2D2D]/60 border border-white/[0.08] rounded-2xl p-7 flex flex-col relative">
              <div
                className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest"
                style={{ background: 'rgba(245,197,24,0.15)', color: '#F5C518', border: '1px solid rgba(245,197,24,0.3)' }}
              >
                White Glove
              </div>
              <div className="mb-6 mt-2">
                <p className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-3">Elite</p>
                <p className="font-display text-6xl leading-none mb-1" style={{ color: '#F5F0E8' }}>$1,999</p>
                <p className="text-xs text-zinc-600">one-time setup</p>
              </div>
              <p className="text-xs text-zinc-500 mb-5 leading-relaxed">
                Best for: Larger tracks, multi-class operations, tracks that want zero involvement
              </p>
              <FeatureList items={ELITE_FEATURES} />
              <a
                href="#contact"
                className="mt-7 block text-center font-black text-sm py-3.5 rounded-xl border-2 border-white/10 text-zinc-300 hover:border-white/20 hover:text-white transition-all"
              >
                Contact Us →
              </a>
            </div>

          </div>
        </div>
      </section>

      {/* Checkered divider */}
      <div className="checkered-divider" />

      {/* Monthly Plans */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2 text-center">Monthly Plans</p>
          <h2 className="font-display text-[clamp(2rem,6vw,3.5rem)] uppercase text-center mb-2" style={{ color: '#F5F0E8' }}>
            Keep It Running
          </h2>
          <p className="text-zinc-500 text-sm text-center mb-12">Pick how much help you want after launch</p>

          <div className="grid md:grid-cols-3 gap-6 items-start">

            {/* Basic */}
            <div className="bg-[#2D2D2D]/60 border border-white/[0.08] rounded-2xl p-7 flex flex-col">
              <div className="mb-1">
                <p className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-3">Basic</p>
                <div className="flex items-baseline gap-1.5 mb-1">
                  <p className="font-display text-5xl leading-none" style={{ color: '#F5F0E8' }}>$49</p>
                  <p className="text-zinc-500 text-sm">/month</p>
                </div>
                <p className="text-xs text-zinc-500 mb-6">Just the website. Nothing else.</p>
              </div>
              <ul className="space-y-2.5 mb-6">
                {[
                  { check: true,  text: 'Hosting and SSL' },
                  { check: true,  text: 'You enter all results yourself' },
                  { check: true,  text: 'You add and manage all drivers yourself' },
                  { check: true,  text: 'You handle all announcements yourself' },
                  { check: true,  text: 'Email support — 72 hour response time' },
                  { check: false, text: 'No minor changes included — edits billed at $75/hour' },
                  { check: false, text: 'Self serve only' },
                ].map(({ check, text }) => (
                  <li key={text} className="flex items-start gap-2.5">
                    <span className={`font-black text-sm leading-none mt-0.5 flex-shrink-0 ${check ? 'text-[#4ade80]' : 'text-zinc-600'}`}>
                      {check ? '✓' : '✗'}
                    </span>
                    <span className={`text-sm leading-relaxed ${check ? 'text-zinc-300' : 'text-zinc-600'}`}>{text}</span>
                  </li>
                ))}
              </ul>
              <a href="#contact" className="block text-center font-black text-sm py-3.5 rounded-xl border-2 border-white/10 text-zinc-300 hover:border-white/20 hover:text-white transition-all mb-4">
                Get Started →
              </a>
              <p className="text-xs text-zinc-700 leading-relaxed italic">
                This plan is for tech-savvy track owners who want full control and don&apos;t need any help.
              </p>
            </div>

            {/* Pro Monthly */}
            <div
              className="rounded-2xl p-7 flex flex-col relative"
              style={{ background: '#2D2D2D', border: '2px solid rgba(232,101,26,0.5)', boxShadow: '0 0 40px rgba(232,101,26,0.08)' }}
            >
              <div
                className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest text-white"
                style={{ background: 'linear-gradient(135deg, #2D5A1B, #3a7a24)' }}
              >
                Most Popular
              </div>
              <div className="mb-1 mt-2">
                <p className="text-xs font-black text-[#E8651A] uppercase tracking-widest mb-3">Pro</p>
                <div className="flex items-baseline gap-1.5 mb-1">
                  <p className="font-display text-5xl leading-none" style={{ color: '#F5C518' }}>$99</p>
                  <p className="text-zinc-500 text-sm">/month</p>
                </div>
                <p className="text-xs text-zinc-500 mb-6">The website plus a real support partner.</p>
              </div>
              <ul className="space-y-2.5 mb-6">
                {[
                  'Everything in Basic, plus:',
                  'Priority support — 12 hour response time',
                  '5 minor changes per month included',
                  'Results review — we double-check before you publish',
                  'Monthly health check',
                  'Rain delay coverage — text us, posted within 15 minutes',
                  'New driver onboarding — we set up each new driver\'s profile',
                  'Season setup — schedule reset and standings prep at no extra charge',
                  'Phone support during race hours on race nights',
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    {item.endsWith(':') ? (
                      <span className="text-xs font-black text-zinc-500 uppercase tracking-widest w-full">{item}</span>
                    ) : (
                      <>
                        <span className="text-[#4ade80] font-black text-sm leading-none mt-0.5 flex-shrink-0">✓</span>
                        <span className="text-sm text-zinc-300 leading-relaxed">{item}</span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
              {/* Gap callout */}
              <div className="rounded-xl p-4 mb-6" style={{ background: 'rgba(232,101,26,0.08)', border: '1px solid rgba(232,101,26,0.2)' }}>
                <p className="text-xs font-black text-[#E8651A] uppercase tracking-widest mb-2">The gap is clear</p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  <span className="text-zinc-300 font-bold">$49</span> = website and hosting, you do everything yourself
                  <br />
                  <span className="text-zinc-300 font-bold">$99</span> = website, hosting, and someone in your corner every race night
                </p>
              </div>
              <a
                href="#contact"
                className="block text-center font-black text-sm py-3.5 rounded-xl text-white transition-all hover:brightness-110 mb-4"
                style={{ background: 'linear-gradient(135deg, #E8651A, #b82d24)', boxShadow: '0 4px 16px rgba(232,101,26,0.3)' }}
              >
                Get Started →
              </a>
              <p className="text-xs text-zinc-700 leading-relaxed italic">
                This plan is for track owners who want a partner, not just a vendor.
              </p>
            </div>

            {/* Managed */}
            <div className="bg-[#2D2D2D]/60 border border-white/[0.08] rounded-2xl p-7 flex flex-col relative">
              <div
                className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest"
                style={{ background: 'rgba(232,101,26,0.15)', color: '#E8651A', border: '1px solid rgba(232,101,26,0.4)' }}
              >
                Hands Off
              </div>
              <div className="mb-1 mt-2">
                <p className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-3">Managed</p>
                <div className="flex items-baseline gap-1 mb-1">
                  <p className="text-zinc-500 text-sm font-bold mr-1">from</p>
                  <p className="font-display text-5xl leading-none" style={{ color: '#F5F0E8' }}>$199</p>
                  <p className="text-zinc-500 text-sm">/month</p>
                </div>
                <p className="text-xs text-zinc-500 mb-6">You run your track. We run your website.</p>
              </div>
              <ul className="space-y-2.5 mb-6">
                {[
                  'Everything in Pro, plus:',
                  'We enter all results — send us a photo of your finishing order, standings update within 2 hours',
                  "We're at the race with you — text us green flag, we're watching",
                  'We manage your drivers — new driver shows up, we add them',
                  'We post race night reminders the morning of every race night',
                  'We handle schedule changes and announcements',
                  'End of season championship recap page',
                  'We are your website team — you have our number, text us',
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    {item.endsWith(':') ? (
                      <span className="text-xs font-black text-zinc-500 uppercase tracking-widest w-full">{item}</span>
                    ) : (
                      <>
                        <span className="text-[#4ade80] font-black text-sm leading-none mt-0.5 flex-shrink-0">✓</span>
                        <span className="text-sm text-zinc-300 leading-relaxed">{item}</span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
              {/* Real pitch callout */}
              <div className="rounded-xl p-4 mb-6" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <p className="text-xs text-zinc-400 leading-relaxed mb-3">
                  A track owner running 12 race nights a year is spending race day worrying about weather,
                  entry fees, tech inspection, flagging, and 40 drivers asking questions. The last thing
                  they want to do at 10pm after the race is log into a website and type in results.
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  $199/month is $2,400/year. If it saves you 3 hours per race night across 12 races
                  that&apos;s 36 hours of your time. At any reasonable value of your time —{' '}
                  <span className="text-white font-bold">that&apos;s a bargain.</span>
                </p>
              </div>
              {/* Pricing examples */}
              <div className="rounded-xl overflow-hidden mb-6" style={{ border: '1px solid rgba(255,255,255,0.06)' }}>
                {[
                  ['8 race nights · 1 class · 20 drivers', '$199/mo'],
                  ['12 race nights · 3 classes · 35 drivers', '$299/mo'],
                  ['20+ race nights · 4+ classes · 50+ drivers', '$399–499/mo'],
                ].map(([desc, price], i, arr) => (
                  <div key={i} className={`flex items-center justify-between px-4 py-3 ${i < arr.length - 1 ? 'border-b border-white/[0.05]' : ''}`} style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <span className="text-xs text-zinc-500">{desc}</span>
                    <span className="text-xs font-black text-white whitespace-nowrap ml-3">{price}</span>
                  </div>
                ))}
              </div>
              <a
                href="#contact"
                className="block text-center font-black text-sm py-3.5 rounded-xl text-white transition-all hover:brightness-110 mb-4"
                style={{ background: 'linear-gradient(135deg, #E8651A, #b82d24)', boxShadow: '0 4px 16px rgba(232,101,26,0.3)' }}
              >
                Get a Custom Quote →
              </a>
              <p className="text-xs text-zinc-700 leading-relaxed italic">
                Price depends on race nights per season, number of classes, and drivers.
                Email <a href="mailto:hello@turn4.live" className="underline underline-offset-2 hover:text-zinc-500 transition-colors">hello@turn4.live</a> for a custom quote.
              </p>
            </div>

          </div>

          {/* Annual note */}
          <p className="text-center text-xs text-zinc-600 mt-8">
            Pay annually and get 2 months free —{' '}
            <span className="text-zinc-500">Basic $490/yr</span>
            {' · '}
            <span className="text-zinc-500">Pro $990/yr</span>
          </p>
        </div>
      </section>

      {/* Checkered divider */}
      <div className="checkered-divider" />

      {/* Add-Ons */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2 text-center">Add-Ons</p>
          <h2 className="font-display text-[clamp(2rem,6vw,3.5rem)] uppercase text-center mb-12" style={{ color: '#F5F0E8' }}>
            Customize Your Package
          </h2>
          <div className="bg-[#2D2D2D]/60 border border-white/[0.06] rounded-2xl overflow-hidden">
            {ADD_ONS.map((addon, i) => (
              <div
                key={addon.label}
                className={`flex items-center justify-between px-6 py-4 ${i < ADD_ONS.length - 1 ? 'border-b border-white/[0.06]' : ''}`}
              >
                <span className="text-sm text-zinc-300">{addon.label}</span>
                <span className="text-sm font-black text-white whitespace-nowrap ml-4">{addon.price}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Checkered divider */}
      <div className="checkered-divider" />

      {/* Universal Includes */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2 text-center">Always Included</p>
          <h2 className="font-display text-[clamp(2rem,6vw,3.5rem)] uppercase text-center mb-12" style={{ color: '#F5F0E8' }}>
            Included on Every Plan
          </h2>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {UNIVERSAL_FEATURES.map(f => (
              <div key={f.label} className="flex items-center gap-3 bg-[#2D2D2D]/50 border border-white/[0.06] rounded-xl px-5 py-4">
                <span className="text-xl flex-shrink-0">{f.icon}</span>
                <span className="text-sm text-zinc-300 font-medium">{f.label}</span>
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
          <p className="text-[11px] font-black text-[#E8651A] tracking-[0.18em] uppercase mb-2 text-center">Examples</p>
          <h2 className="font-display text-[clamp(2rem,6vw,3.5rem)] uppercase text-center mb-12" style={{ color: '#F5F0E8' }}>
            See What We Build
          </h2>
          <div className="grid md:grid-cols-2 gap-6">

            {/* YardKartz */}
            <div className="bg-[#2D2D2D]/60 border border-[#F26419]/20 rounded-2xl p-7 flex flex-col">
              <div
                className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 mb-4 text-xs font-bold uppercase tracking-widest self-start"
                style={{ background: 'rgba(242,100,25,0.15)', color: '#F26419', border: '1px solid rgba(242,100,25,0.3)' }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#F26419]" />
                Live Site
              </div>
              <h3 className="text-2xl font-black text-white mb-1">YardKartz — The Handle</h3>
              <p className="text-zinc-500 text-sm mb-4">Westville, IN</p>
              <p className="text-zinc-400 text-sm leading-relaxed mb-6 flex-1">
                1/8 mile dirt oval. Handle Stock Predator class. Race Director Mad Mike Miller
                runs Saturday night points races all season. Fans check results, standings,
                and the schedule right from their phones at the track.
              </p>
              <a
                href="https://www.yardkartz.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-bold text-sm px-5 py-3 rounded-lg border border-white/10 text-zinc-300 hover:text-white hover:border-white/20 transition-all self-start"
              >
                View Live Site →
              </a>
            </div>

            {/* Demo */}
            <div className="bg-[#2D2D2D]/60 border border-[#2D5A1B]/30 rounded-2xl p-7 flex flex-col">
              <div
                className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 mb-4 text-xs font-bold uppercase tracking-widest self-start"
                style={{ background: 'rgba(45,90,27,0.2)', color: '#5aaa3a', border: '1px solid rgba(45,90,27,0.5)' }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#5aaa3a]" />
                Live Demo
              </div>
              <h3 className="text-2xl font-black text-white mb-1">Demo Track</h3>
              <p className="text-zinc-500 text-sm mb-4">Click around and explore a full example</p>
              <p className="text-zinc-400 text-sm leading-relaxed mb-6 flex-1">
                A fully functional demo showing everything a Turn4-powered track website can do —
                live schedule, results, standings, and driver roster, all on one page.
              </p>
              <a
                href="https://demo.turn4.live"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-bold text-sm px-5 py-3 rounded-lg border border-[#2D5A1B]/40 text-zinc-300 hover:text-white hover:border-[#2D5A1B]/70 transition-all self-start"
              >
                View Demo →
              </a>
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
            Live in 72 Hours
          </h2>
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-8">
            {STEPS.map((step, i) => (
              <div key={step.number} className="relative">
                {i < STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-6 left-[calc(100%_-_12px)] w-6 h-px bg-white/10 z-10" />
                )}
                <div className="font-display text-5xl leading-none mb-4" style={{ color: 'rgba(232,101,26,0.3)' }}>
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
              <div key={faq.q} className="bg-[#2D2D2D]/60 border border-white/[0.06] rounded-xl p-6 hover:border-white/10 transition-colors">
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
          <h2 className="font-display text-[clamp(2rem,6vw,3.5rem)] uppercase text-center mb-2" style={{ color: '#F5F0E8' }}>
            {"Let's Get Your Track Online"}
          </h2>
          <p className="text-zinc-500 text-sm text-center mb-10">
            Email{' '}
            <a href="mailto:hello@turn4.live" className="text-zinc-400 hover:text-white transition-colors underline underline-offset-2">
              hello@turn4.live
            </a>
            {' '}or fill out the form below.
          </p>
          <div className="bg-[#2D2D2D]/60 border border-white/[0.06] rounded-2xl p-8">
            <ContactForm />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.05] py-10 px-6">
        <div className="max-w-5xl mx-auto flex flex-col items-center gap-2 text-center">
          <a href="mailto:hello@turn4.live" className="text-sm text-zinc-400 hover:text-white transition-colors">
            hello@turn4.live
          </a>
          <p className="text-[11px] text-zinc-700">
            Built by{' '}
            <a href="/" className="font-bold text-[#E8651A] hover:brightness-110 transition-colors">Turn4</a>
            {' — '}
            <a href="/" className="hover:text-zinc-400 transition-colors">turn4.live</a>
          </p>
          <p className="text-[11px] text-zinc-700">Racing Never Stops 🟠</p>
        </div>
      </footer>

    </div>
  )
}
