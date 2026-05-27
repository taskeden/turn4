'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'

export async function saveSeason(formData: FormData): Promise<{ error?: string; seriesId?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const seriesId = formData.get('series_id') as string | null
  const name = formData.get('name') as string
  const year = parseInt(formData.get('year') as string) || new Date().getFullYear()
  const totalRounds = parseInt(formData.get('total_rounds') as string) || null
  const description = formData.get('description') as string
  const classId = formData.get('class_id') as string
  const pointsJson = formData.get('points_structure') as string

  if (!name) return { error: 'Season name is required' }
  if (!classId) return { error: 'A racing class is required' }

  let points_structure: Record<string, number> | null = null
  if (pointsJson) {
    try {
      points_structure = JSON.parse(pointsJson)
    } catch {
      return { error: 'Invalid points structure' }
    }
  }

  let finalSeriesId = seriesId

  if (seriesId) {
    const { error } = await supabase
      .from('series')
      .update({
        name,
        year,
        total_rounds: totalRounds,
        description: description || null,
        is_active: true,
      } as object)
      .eq('id', seriesId)
      .eq('tenant_id', tenantId)
    if (error) return { error: error.message }
  } else {
    const { data, error } = await supabase
      .from('series')
      .insert({
        tenant_id: tenantId,
        name,
        year,
        total_rounds: totalRounds,
        description: description || null,
        is_active: true,
      } as object)
      .select('id')
      .single()
    if (error) return { error: error.message }
    finalSeriesId = data.id
  }

  // Upsert points program for this class
  const { data: existing } = await supabase
    .from('points_programs')
    .select('id')
    .eq('series_id', finalSeriesId!)
    .eq('class_id', classId)
    .maybeSingle()

  const programName = `${year} ${name}`

  if (existing) {
    await supabase
      .from('points_programs')
      .update({ name: programName, points_structure } as object)
      .eq('id', existing.id)
  } else {
    await supabase
      .from('points_programs')
      .insert({
        series_id: finalSeriesId!,
        class_id: classId,
        name: programName,
        points_structure,
      } as object)
  }

  revalidatePath('/points')
  return { seriesId: finalSeriesId! }
}

export async function deactivateSeason(seriesId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  const cookieStore = await cookies()
  const role = cookieStore.get('user_role')?.value
  if (role !== 'track_admin' && role !== 'super_admin') {
    return { error: 'Unauthorized' }
  }

  const { error } = await supabase
    .from('series')
    .update({ is_active: false } as object)
    .eq('id', seriesId)
    .eq('tenant_id', tenantId)

  if (error) return { error: error.message }
  revalidatePath('/points')
  return {}
}
