'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { revalidatePath } from 'next/cache'
import { recalculateStandings } from './points'

export async function editResultPromoter(
  resultId: string,
  fields: { finishing_position?: number; points_earned?: number; is_official?: boolean },
): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const { data: existing } = await supabase
    .from('results')
    .select('id')
    .eq('id', resultId)
    .eq('tenant_id', tenantId)
    .single()

  if (!existing) return { error: 'Result not found' }

  const { error } = await supabase
    .from('results')
    .update(fields as object)
    .eq('id', resultId)

  if (error) return { error: error.message }
  revalidatePath('/dashboard/results')
  revalidatePath('/points')
  return {}
}

export async function setEventResultsOfficial(eventId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const { data: event } = await supabase
    .from('events')
    .select('id')
    .eq('id', eventId)
    .eq('tenant_id', tenantId)
    .single()

  if (!event) return { error: 'Event not found' }

  const { error } = await supabase
    .from('results')
    .update({ is_official: true } as object)
    .eq('event_id', eventId)
    .eq('tenant_id', tenantId)

  if (error) return { error: error.message }

  await recalculateStandings()
  revalidatePath('/dashboard/results')
  revalidatePath('/points')
  return {}
}
