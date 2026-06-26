import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { PublicNavbar } from '@/components/nav/public-navbar'
import { ShareButton } from './share-button'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ driverId: string }>
}): Promise<Metadata> {
  const { driverId } = await params
  const admin = createAdminClient()
  const { data: driver } = await admin
    .from('drivers')
    .select('first_name, last_name, city, state, bio, profile_color, cars(car_number, color)')
    .eq('id', driverId)
    .single()
  if (!driver) return { title: 'Driver — Turn4' }
  const cars = (driver.cars as unknown as { car_number: string; color: string | null }[]) ?? []
  const car = cars[0]
  const name = `${driver.first_name} ${driver.last_name}`
  const location = [driver.city, driver.state].filter(Boolean).join(', ')
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://turn4.live'
  const ogImage = `${siteUrl}/api/og/driver/${driverId}`
  return {
    title: `${name}${car ? ` #${car.car_number}` : ''} — Turn4 Driver Profile`,
    description: `Follow ${name}${location ? ` from ${location}` : ''} on Turn4. Race results, standings, and career stats.${driver.bio ? ` ${(driver.bio as string).slice(0, 120)}` : ''}`,
    openGraph: {
      title: `${name}${car ? ` #${car.car_number}` : ''} — Turn4`,
      description: `Follow ${name}'s racing season on Turn4.`,
      images: [{ url: ogImage, width: 1200, height: 630 }],
      type: 'profile',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${name}${car ? ` #${car.car_number}` : ''} — Turn4`,
      description: `Follow ${name}'s racing season on Turn4.`,
      images: [ogImage],
    },
  }
}

function fmtDate(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function posLabel(p: number) {
  if (p === 1) return '1st'
  if (p === 2) return '2nd'
  if (p === 3) return '3rd'
  return `${p}th`
}

export default async function PublicDriverPage({
  params,
}: {
  params: Promise<{ driverId: string }>
}) {
  const { driverId } = await params
  const admin = createAdminClient()

  const { data: driver } = await admin
    .from('drivers')
    .select(
      'id, first_name, last_name, city, state, bio, avatar_url, is_active, profile_id, profile_color, number_graphic_url, cover_photo_url, racing_since, favorite_track, favorite_track_id, racing_style, favorite_condition, biggest_rival, career_highlight, pre_race_ritual, kart_colors, engine_type, kart_make, sponsor, instagram_url, facebook_url, youtube_url',
    )
    .eq('id', driverId)
    .single()

  if (!driver || !(driver.is_active as boolean)) notFound()

  const isClaimed = !!(driver.profile_id as string | null)
  const favoriteTrackId = (driver.favorite_track_id as string | null) ?? null

  const [primaryCarRes, standingsRes, homeTrackRes, homeTrackDriverCountRes] = await Promise.all([
    admin
      .from('cars')
      .select('id, car_number, color, photo_url, number_graphic_url')
      .eq('driver_id', driverId)
      .eq('is_primary', true)
      .maybeSingle(),
    admin
      .from('points_standings')
      .select('position, points_total, wins, starts:events_started, tenant_id, tenants(name, slug)')
      .eq('driver_id', driverId),
    favoriteTrackId
      ? admin.from('tenants').select('id, name, slug, city, state, primary_color, logo_url').eq('id', favoriteTrackId).single()
      : Promise.resolve({ data: null }),
    favoriteTrackId
      ? admin.from('drivers').select('*', { count: 'exact', head: true }).eq('favorite_track_id', favoriteTrackId).eq('is_active', true)
      : Promise.resolve({ count: null }),
  ])

  const primaryCar = primaryCarRes.data as {
    id: string
    car_number: string
    color: string | null
    photo_url: string | null
    number_graphic_url: string | null
  } | null

  type HomeTrack = { id: string; name: string; slug: string; city: string | null; state: string | null; primary_color: string | null; logo_url: string | null }
  const homeTrack = (homeTrackRes as { data: HomeTrack | null }).data
  const homeTrackDriverCount = (homeTrackDriverCountRes as { count: number | null }).count ?? 0

  const driverColor =
    (driver.profile_color as string | null) ??
    (primaryCar?.color as string | null) ??
    '#ff5a1f'
  const carNumber = (primaryCar?.car_number as string) ?? '?'

  const { data: allResults } = await admin
    .from('results')
    .select(
      'id, finishing_position, points_earned, races(id, race_type, race_status:status, event_id, events(id, name, event_date, tenant_id, tenants(name, slug)))',
    )
    .eq('driver_id', driverId)
    .order('created_at', { ascending: false })
    .limit(50)

  type ResultRow = {
    id: string
    finishing_position: number | null
    points_earned: number | null
    races: {
      id: string
      race_type: string
      race_status: string
      event_id: string
      events: {
        id: string
        name: string
        event_date: string
        tenant_id: string
        tenants: { name: string; slug: string } | null
      } | null
    } | null
  }
  const results = (
    (allResults ?? []) as unknown as ResultRow[]
  ).filter(
    r => r.races?.race_type === 'feature' && r.races?.race_status === 'complete',
  )

  const starts = results.length
  const wins = results.filter(r => r.finishing_position === 1).length
  const top5s = results.filter(r => (r.finishing_position ?? 99) <= 5).length
  const top10s = results.filter(r => (r.finishing_position ?? 99) <= 10).length

  const recentForm = results.slice(0, 5).map(r => {
    const pos = r.finishing_position
    if (pos === 1) return { label: 'W', color: '#F5C518', title: '1st Place Win' }
    if (pos != null && pos <= 3)
      return { label: 'P' + pos, color: '#ff5a1f', title: `${pos}nd/3rd Place` }
    if (pos != null && pos <= 5)
      return { label: 'T5', color: '#aaa', title: `${pos}th Place` }
    if (pos != null && pos <= 10)
      return { label: 'T10', color: '#555', title: `${pos}th Place` }
    if (pos != null) return { label: String(pos), color: '#444', title: `${pos}th Place` }
    return { label: 'DNF', color: '#CC2222', title: 'DNF/DNS' }
  })

  let winStreak = 0
  let top5Streak = 0
  for (const r of results) {
    if (r.finishing_position === 1) winStreak++
    else break
  }
  for (const r of results) {
    if ((r.finishing_position ?? 99) <= 5) top5Streak++
    else break
  }

  type StandingRow = {
    position: number | null
    points_total: number | null
    wins: number | null
    starts: number | null
    tenant_id: string
    tenants: { name: string; slug: string } | null
  }
  const standings = (standingsRes.data ?? []) as unknown as StandingRow[]

  const driverName = `${driver.first_name as string} ${driver.last_name as string}`
  const location = [driver.city, driver.state].filter(Boolean).join(', ')

  const hasRacingIdentity =
    driver.racing_style ||
    driver.favorite_condition ||
    driver.favorite_track ||
    driver.career_highlight ||
    driver.pre_race_ritual ||
    driver.racing_since
  const hasKartInfo =
    driver.kart_make ||
    driver.engine_type ||
    driver.kart_colors ||
    driver.sponsor ||
    primaryCar?.photo_url ||
    primaryCar?.number_graphic_url ||
    driver.number_graphic_url

  const numberGraphic =
    (driver.number_graphic_url as string | null) ??
    (primaryCar?.number_graphic_url as string | null) ??
    null

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-white">
      <PublicNavbar currentPage="drivers" />

      {/* COVER */}
      <div className="relative h-64 sm:h-80 overflow-hidden">
        {driver.cover_photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={driver.cover_photo_url as string}
            alt={`${driverName} cover`}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(135deg, ${driverColor}40 0%, #1A1A1A 60%, ${driverColor}20 100%)`,
            }}
          />
        )}
        {/* gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-[#1A1A1A]/40 to-transparent" />

        {/* Center: number or graphic */}
        <div className="absolute inset-0 flex items-center justify-center">
          {numberGraphic ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={numberGraphic}
              alt={`#${carNumber}`}
              className="h-32 w-auto mx-auto drop-shadow-2xl"
            />
          ) : (
            <span
              style={{ color: driverColor }}
              className="text-[120px] sm:text-[160px] font-black leading-none drop-shadow-2xl select-none"
            >
              {carNumber}
            </span>
          )}
        </div>

        {/* Bottom: name + location */}
        <div className="absolute bottom-4 left-4 right-4">
          <h1 className="text-2xl sm:text-3xl font-black text-white drop-shadow-lg">
            {driverName}
          </h1>
          {location && (
            <p className="text-sm text-zinc-300 mt-0.5 drop-shadow-md">{location}</p>
          )}
        </div>
      </div>

      <main className="max-w-2xl mx-auto px-4 pb-16">

        {/* PROFILE INFO ROW */}
        <div className="-mt-8 relative z-10 mb-8 flex items-end gap-4">
          {driver.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={driver.avatar_url as string}
              alt={driverName}
              className="w-20 h-20 rounded-full object-cover border-4 border-[#1A1A1A] flex-shrink-0 shadow-xl"
            />
          ) : (
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center font-black text-xl border-4 border-[#1A1A1A] flex-shrink-0 shadow-xl"
              style={{ background: driverColor, color: '#000' }}
            >
              {(driver.first_name as string)[0]}
              {(driver.last_name as string)[0]}
            </div>
          )}
          <div className="pb-1 flex-1 min-w-0">
            {driver.racing_since && (
              <p className="text-xs text-zinc-500 font-semibold mb-1">
                Racing since {driver.racing_since as number}
              </p>
            )}
            {/* Social icons */}
            {(driver.instagram_url || driver.facebook_url || driver.youtube_url) && (
              <div className="flex items-center gap-2 flex-wrap">
                {driver.instagram_url && (
                  <a
                    href={driver.instagram_url as string}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-zinc-500 hover:text-[#ff5a1f] transition-colors"
                    aria-label="Instagram"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                    </svg>
                  </a>
                )}
                {driver.facebook_url && (
                  <a
                    href={driver.facebook_url as string}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-zinc-500 hover:text-[#ff5a1f] transition-colors"
                    aria-label="Facebook"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                  </a>
                )}
                {driver.youtube_url && (
                  <a
                    href={driver.youtube_url as string}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-zinc-500 hover:text-[#ff5a1f] transition-colors"
                    aria-label="YouTube"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                    </svg>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* STATS BAR */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Starts', value: starts, accent: false },
            { label: 'Wins', value: wins, accent: wins > 0, trophy: wins > 0 },
            { label: 'Top 5s', value: top5s, accent: false },
            { label: 'Top 10s', value: top10s, accent: false },
          ].map(stat => (
            <div
              key={stat.label}
              className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center"
            >
              <p
                className={`text-2xl font-black ${
                  stat.accent ? 'text-[#F5C518]' : 'text-white'
                }`}
              >
                {stat.trophy ? `${stat.value}` : stat.value}
              </p>
              <p className="text-[11px] text-zinc-500 mt-1">
                {stat.trophy ? `${stat.label}` : stat.label}
              </p>
            </div>
          ))}
        </div>

        {/* HOME TRACK */}
        {homeTrack && (
          <div className="mb-6">
            <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-3">Home Track</p>
            <a
              href={`/${homeTrack.slug}`}
              className="flex items-center gap-4 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 hover:border-zinc-600 transition-colors group"
            >
              {homeTrack.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={homeTrack.logo_url}
                  alt={homeTrack.name}
                  className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
                />
              ) : (
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg flex-shrink-0"
                  style={{ background: `${homeTrack.primary_color ?? '#ff5a1f'}20`, color: homeTrack.primary_color ?? '#ff5a1f' }}
                >
                  {homeTrack.name[0]}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p
                  className="font-black text-base leading-tight group-hover:brightness-125 transition-all"
                  style={{ color: homeTrack.primary_color ?? '#ff5a1f' }}
                >
                  {homeTrack.name}
                </p>
                {(homeTrack.city || homeTrack.state) && (
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {[homeTrack.city, homeTrack.state].filter(Boolean).join(', ')}
                  </p>
                )}
                {homeTrackDriverCount > 1 && (
                  <p className="text-xs text-zinc-600 mt-0.5">{homeTrackDriverCount} drivers call this home</p>
                )}
              </div>
              <span className="text-xs font-bold text-zinc-600 group-hover:text-zinc-300 transition-colors flex-shrink-0">
                View →
              </span>
            </a>
          </div>
        )}

        {/* RECENT FORM */}
        {recentForm.length > 0 && (
          <div className="mb-6">
            <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-3">
              Recent Form
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              {recentForm.map((f, i) => (
                <div
                  key={i}
                  title={f.title}
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-xs font-black border"
                  style={{
                    color: f.color,
                    borderColor: f.color,
                    background: `${f.color}15`,
                  }}
                >
                  {f.label}
                </div>
              ))}
              {winStreak >= 2 && (
                <div
                  className="ml-2 px-2.5 py-1 rounded-full border text-xs font-bold"
                  style={{
                    color: '#F5C518',
                    borderColor: '#F5C51840',
                    background: '#F5C51810',
                  }}
                >
                  {winStreak}-race win streak
                </div>
              )}
              {winStreak < 2 && top5Streak >= 3 && (
                <div
                  className="ml-2 px-2.5 py-1 rounded-full border text-xs font-bold"
                  style={{
                    color: '#ff5a1f',
                    borderColor: '#ff5a1f40',
                    background: '#ff5a1f10',
                  }}
                >
                  {top5Streak} straight Top 5s
                </div>
              )}
            </div>
          </div>
        )}

        {/* RACING IDENTITY */}
        {hasRacingIdentity && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-6">
            <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-4">
              Racing Identity
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-3">
                {driver.racing_style && (
                  <div>
                    <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-1">
                      Racing Style
                    </p>
                    <span
                      className="inline-block text-xs font-bold px-2.5 py-1 rounded-full border"
                      style={{
                        color: driverColor,
                        borderColor: `${driverColor}40`,
                        background: `${driverColor}10`,
                      }}
                    >
                      {driver.racing_style as string}
                    </span>
                  </div>
                )}
                {driver.favorite_condition && (
                  <div>
                    <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-1">
                      Favorite Condition
                    </p>
                    <span
                      className="inline-block text-xs font-bold px-2.5 py-1 rounded-full border border-zinc-700 text-zinc-300"
                    >
                      {driver.favorite_condition as string}
                    </span>
                  </div>
                )}
                {driver.racing_since && (
                  <div>
                    <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-1">
                      Racing Since
                    </p>
                    <p className="text-sm font-semibold text-white">
                      {driver.racing_since as number}
                    </p>
                  </div>
                )}
                {driver.favorite_track && (
                  <div>
                    <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-1">
                      Favorite Track
                    </p>
                    <p className="text-sm text-zinc-300">{driver.favorite_track as string}</p>
                  </div>
                )}
              </div>
              <div className="space-y-3">
                {driver.career_highlight && (
                  <div
                    className="pl-3 py-2 italic"
                    style={{ borderLeft: `3px solid ${driverColor}` }}
                  >
                    <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-1 not-italic">
                      Career Highlight
                    </p>
                    <p className="text-sm text-zinc-200 leading-relaxed">
                      &ldquo;{driver.career_highlight as string}&rdquo;
                    </p>
                  </div>
                )}
                {driver.pre_race_ritual && (
                  <div>
                    <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-1">
                      Pre-Race Ritual
                    </p>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {driver.pre_race_ritual as string}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* KART SECTION */}
        {hasKartInfo && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden mb-6">
            {primaryCar?.photo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={primaryCar.photo_url as string}
                alt="Kart"
                className="w-full object-cover max-h-56"
              />
            )}
            <div className="p-5">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-4">
                The Kart
              </p>
              <div className="flex items-center gap-4 mb-4">
                {numberGraphic ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={numberGraphic}
                    alt={`#${carNumber}`}
                    className="h-16 w-auto drop-shadow-lg"
                  />
                ) : (
                  <span
                    className="text-5xl font-black leading-none"
                    style={{ color: driverColor }}
                  >
                    {carNumber}
                  </span>
                )}
                <div>
                  {driver.kart_make && (
                    <p className="text-sm font-bold text-white">{driver.kart_make as string}</p>
                  )}
                  {driver.engine_type && (
                    <p className="text-xs text-zinc-400">{driver.engine_type as string}</p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {driver.kart_colors && (
                  <div>
                    <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-0.5">
                      Colors
                    </p>
                    <p className="text-sm text-zinc-300">{driver.kart_colors as string}</p>
                  </div>
                )}
                {driver.sponsor && (
                  <div>
                    <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider mb-0.5">
                      Sponsored by
                    </p>
                    <p className="text-sm text-zinc-300">{driver.sponsor as string}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* BIO */}
        {driver.bio && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-6">
            <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3">
              About {driver.first_name as string}
            </p>
            <p className="text-sm text-zinc-300 leading-relaxed">{driver.bio as string}</p>
          </div>
        )}

        {/* RIVALRY */}
        {driver.biggest_rival && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-6">
            <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2">
              Biggest Rival
            </p>
            <p
              className="text-2xl font-black"
              style={{ color: driverColor }}
            >
              {driver.biggest_rival as string}
            </p>
          </div>
        )}

        {/* POINTS STANDINGS */}
        {standings.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden mb-6">
            <div className="px-4 py-3 border-b border-zinc-800">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                Points Standings
              </p>
            </div>
            <div className="divide-y divide-zinc-800/60">
              {standings.map((s, i) => (
                <div key={i} className="flex items-center px-4 py-3 gap-3">
                  <span className="font-black text-lg tabular-nums w-6 text-zinc-400">
                    {s.position ?? '—'}
                  </span>
                  <div className="flex-1">
                    {s.tenants && (
                      <a
                        href={`/${s.tenants.slug}`}
                        className="text-sm font-semibold text-white hover:text-[#ff5a1f] transition-colors"
                      >
                        {s.tenants.name}
                      </a>
                    )}
                  </div>
                  <span className="font-black text-white tabular-nums">
                    {(s.points_total ?? 0).toLocaleString()} pts
                  </span>
                  {(s.wins ?? 0) > 0 && (
                    <span className="text-xs text-yellow-500">{s.wins}W</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* RESULTS TABLE */}
        {results.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden mb-6">
            <div className="px-4 py-3 border-b border-zinc-800">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                Feature Results
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-800">
                    <th className="text-left px-4 py-2.5 text-[10px] font-bold text-zinc-600 uppercase">
                      Event
                    </th>
                    <th className="text-left px-2 py-2.5 text-[10px] font-bold text-zinc-600 uppercase hidden sm:table-cell">
                      Track
                    </th>
                    <th className="text-right px-4 py-2.5 text-[10px] font-bold text-zinc-600 uppercase">
                      Finish
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {results.slice(0, 15).map(r => {
                    const event = r.races?.events
                    const pos = r.finishing_position
                    return (
                      <tr key={r.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-white leading-tight">
                            {event?.name ?? '—'}
                          </p>
                          <p className="text-[11px] text-zinc-500 mt-0.5">
                            {event?.event_date ? fmtDate(event.event_date) : ''}
                          </p>
                        </td>
                        <td className="px-2 py-3 hidden sm:table-cell">
                          {event?.tenants && (
                            <a
                              href={`/${event.tenants.slug}`}
                              className="text-xs text-zinc-400 hover:text-[#ff5a1f] transition-colors"
                            >
                              {event.tenants.name}
                            </a>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`font-black text-sm ${
                              pos === 1
                                ? 'text-yellow-400'
                                : pos != null && pos <= 3
                                ? 'text-white'
                                : pos != null && pos <= 5
                                ? 'text-zinc-200'
                                : 'text-zinc-500'
                            }`}
                          >
                            {pos != null ? posLabel(pos) : '—'}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {starts === 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center mb-6">
            <p className="text-zinc-500 text-sm">No official feature results yet.</p>
          </div>
        )}

        {/* SHARE SECTION */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-6">
          <p className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-3">
            Share Profile
          </p>
          <ShareButton
            name={driverName}
            number={carNumber}
            driverId={driverId}
            color={driverColor}
          />
        </div>
      </main>

      {/* CLAIM CTA */}
      {!isClaimed && (
        <div className="sticky bottom-0 z-30 border-t border-white/[0.08] bg-[#1A1A1A]/95 backdrop-blur-md">
          <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <p className="text-sm text-zinc-400">
              <span className="font-bold text-white">Is this you?</span> Claim your Turn4
              profile to edit your bio, avatar, and kart info.
            </p>
            <a
              href={`/drivers/join?claim=${driverId}`}
              className="flex-shrink-0 text-sm font-black px-4 py-2 rounded-xl text-black transition-all hover:brightness-110"
              style={{ background: '#ff5a1f' }}
            >
              Claim Profile →
            </a>
          </div>
        </div>
      )}

      <footer className="border-t border-white/[0.05] py-6 px-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/" className="text-[11px] text-zinc-700 hover:text-zinc-400 transition-colors">
            Powered by <span className="font-bold text-[#ff5a1f]">Turn4</span>
          </a>
          <a
            href={`/drivers/compare?a=${driverId}`}
            className="text-[11px] text-zinc-600 hover:text-[#ff5a1f] transition-colors font-semibold"
          >
            Head-to-Head →
          </a>
        </div>
      </footer>
    </div>
  )
}
