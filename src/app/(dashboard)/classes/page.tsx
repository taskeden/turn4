import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { ClassesClient } from './classes-client'

export default async function ClassesPage() {
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()

  const { data } = await supabase
    .from('classes')
    .select('id, name, short_name, color, sort_order, description, is_active')
    .eq('tenant_id', activeTenantId)
    .order('sort_order')
    .order('name')

  return <ClassesClient classes={data ?? []} />
}
