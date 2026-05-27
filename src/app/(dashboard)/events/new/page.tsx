import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { NewEventForm } from './new-event-form'

export default async function NewEventPage() {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const { data: classes } = await supabase
    .from('classes')
    .select('id, name, short_name, color, sort_order')
    .eq('tenant_id', tenantId)
    .eq('status', 'active')
    .order('sort_order')

  return <NewEventForm classes={classes ?? []} />
}
