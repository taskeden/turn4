'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { revalidatePath } from 'next/cache'

export async function saveClass(formData: FormData): Promise<{ error?: string; id?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const id = formData.get('id') as string | null
  const name = (formData.get('name') as string).trim()
  const shortName = (formData.get('short_name') as string).trim()
  const color = (formData.get('color') as string).trim() || '#E8651A'
  const sortOrder = parseInt(formData.get('sort_order') as string) || 0
  const description = (formData.get('description') as string).trim() || null

  if (!name) return { error: 'Class name is required' }

  const payload = {
    tenant_id: tenantId,
    name,
    short_name: shortName || name.slice(0, 6).toUpperCase(),
    color,
    sort_order: sortOrder,
    description,
    is_active: true,
  }

  if (id) {
    console.log('[saveClass] UPDATE payload:', JSON.stringify(payload))
    const { error } = await supabase
      .from('classes')
      .update(payload as object)
      .eq('id', id)
      .eq('tenant_id', tenantId)
    if (error) {
      console.error('[saveClass] UPDATE error:', JSON.stringify(error))
      return { error: error.message }
    }
  } else {
    console.log('[saveClass] INSERT payload:', JSON.stringify(payload))
    const { data, error } = await supabase
      .from('classes')
      .insert(payload as object)
      .select('id')
      .single()
    if (error) {
      console.error('[saveClass] INSERT error:', JSON.stringify(error))
      return { error: error.message }
    }
    revalidatePath('/classes')
    return { id: data.id }
  }

  revalidatePath('/classes')
  return {}
}

export async function toggleClassStatus(classId: string, isActive: boolean): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  console.log('[toggleClassStatus] UPDATE payload:', JSON.stringify({ is_active: isActive }), 'classId:', classId)
  const { error } = await supabase
    .from('classes')
    .update({ is_active: isActive } as object)
    .eq('id', classId)
    .eq('tenant_id', tenantId)

  if (error) {
    console.error('[toggleClassStatus] UPDATE error:', JSON.stringify(error))
    return { error: error.message }
  }
  revalidatePath('/classes')
  return {}
}

export async function deleteClass(classId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const { error } = await supabase
    .from('classes')
    .delete()
    .eq('id', classId)
    .eq('tenant_id', tenantId)

  if (error) return { error: error.message }
  revalidatePath('/classes')
  return {}
}
