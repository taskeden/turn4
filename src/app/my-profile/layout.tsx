import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { DriverLayoutClient } from './driver-layout-client'

export default async function MyProfileLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  return (
    <DriverLayoutClient userEmail={user.email}>
      {children}
    </DriverLayoutClient>
  )
}
