import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { EditForms } from './edit-forms'
import { FavoriteTrackPicker } from './favorite-track-picker'
import type { TrackOption } from './favorite-track-picker'

export default async function EditProfilePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const admin = createAdminClient()

  const { data: profileRaw } = await admin
    .from('profiles')
    .select('id, driver_id')
    .eq('id', user.id)
    .single()

  const profile = profileRaw as { id: string; driver_id: string | null } | null
  let driverId: string | null = profile?.driver_id ?? null

  if (!driverId) {
    const { data: linked } = await admin
      .from('drivers')
      .select('id')
      .eq('profile_id', user.id)
      .maybeSingle()
    driverId = (linked?.id as string) ?? null
  }

  if (!driverId) redirect('/drivers/join')

  const [driverRes, carRes, tracksRes] = await Promise.all([
    admin
      .from('drivers')
      .select(
        'id, first_name, last_name, city, state, bio, avatar_url, profile_color, number_graphic_url, cover_photo_url, racing_since, favorite_track, favorite_track_id, racing_style, favorite_condition, biggest_rival, career_highlight, pre_race_ritual, kart_colors, engine_type, kart_make, sponsor, instagram_url, facebook_url, youtube_url',
      )
      .eq('id', driverId)
      .single(),
    admin
      .from('cars')
      .select('id, car_number, color, make, photo_url, number_graphic_url')
      .eq('driver_id', driverId)
      .eq('is_primary', true)
      .maybeSingle(),
    admin
      .from('tenants')
      .select('id, name, city, state, primary_color, slug')
      .eq('is_active', true)
      .eq('type', 'track')
      .order('name'),
  ])

  interface DriverFull {
    id: string
    first_name: string
    last_name: string
    city: string | null
    state: string | null
    bio: string | null
    avatar_url: string | null
    profile_color: string | null
    number_graphic_url: string | null
    cover_photo_url: string | null
    racing_since: number | null
    favorite_track: string | null
    favorite_track_id: string | null
    racing_style: string | null
    favorite_condition: string | null
    biggest_rival: string | null
    career_highlight: string | null
    pre_race_ritual: string | null
    kart_colors: string | null
    engine_type: string | null
    kart_make: string | null
    sponsor: string | null
    instagram_url: string | null
    facebook_url: string | null
    youtube_url: string | null
  }

  interface CarFull {
    id: string
    car_number: string
    color: string | null
    make: string | null
    photo_url: string | null
    number_graphic_url: string | null
  }

  const driver = driverRes.data as unknown as DriverFull | null
  if (!driver) redirect('/my-profile')

  const car = carRes.data as unknown as CarFull | null
  const activeTracks = (tracksRes.data ?? []) as unknown as TrackOption[]

  return (
    <div className="min-h-screen bg-[#1A1A1A]">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-center gap-3 mb-8">
          <a
            href="/my-profile"
            className="text-zinc-500 hover:text-white transition-colors text-sm"
          >
            ← Back
          </a>
          <h1 className="text-2xl font-black text-white">Edit Profile</h1>
        </div>
        <EditForms driver={driver} car={car} />

        {/* Home Track */}
        <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 mt-6">
          <h2 className="text-lg font-black text-white mb-1">Home Track</h2>
          <p className="text-xs text-zinc-500 mb-5">
            Show your home track on your profile. Only tracks on the Turn4 network are listed.
          </p>
          <FavoriteTrackPicker
            driverId={driver.id}
            initialTrackId={driver.favorite_track_id ?? null}
            tracks={activeTracks}
          />
        </section>
      </div>
    </div>
  )
}
