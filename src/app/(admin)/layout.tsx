import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { AdminLayoutClient } from '@/components/admin/admin-layout-client'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/admin/login')

  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('profiles')
    .select('role, first_name, last_name, email')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'super_admin') redirect('/admin/login')

  const userName = profile.first_name
    ? `${profile.first_name} ${profile.last_name ?? ''}`.trim()
    : null

  return (
    <AdminLayoutClient
      userEmail={user.email}
      userName={userName}
    >
      {children}
    </AdminLayoutClient>
  )
}
