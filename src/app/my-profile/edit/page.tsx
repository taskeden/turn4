import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { EditForms } from './edit-forms'

export default async function EditProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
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
    const { data: linked } = await admin.from('drivers').select('id').eq('profile_id', user.id).maybeSingle()
    driverId = (linked?.id as string) ?? null
  }

  if (!driverId) redirect('/drivers/join')

  const [driverRes, carRes] = await Promise.all([
    admin.from('drivers').select('id, first_name, last_name, city, state, bio, avatar_url').eq('id', driverId).single(),
    admin.from('cars').select('id, car_number, color, make').eq('driver_id', driverId).eq('is_primary', true).maybeSingle(),
  ])

  const driver = driverRes.data as { id: string; first_name: string; last_name: string; city: string | null; state: string | null; bio: string | null; avatar_url: string | null } | null
  if (!driver) redirect('/my-profile')

  const car = carRes.data as { id: string; car_number: string; color: string | null; make: string | null } | null

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <div className="flex items-center gap-3 mb-8">
        <a href="/my-profile" className="text-zinc-500 hover:text-white transition-colors text-sm">← Back</a>
        <h1 className="text-2xl font-black text-white">Edit Profile</h1>
      </div>
      <EditForms driver={driver} car={car} />
    </div>
  )
}
