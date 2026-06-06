'use server'

import { createAdminClient } from '@/lib/supabase/server'

export interface LeadState {
  success?: boolean
  error?: string
}

export async function submitLead(
  _prevState: LeadState | undefined,
  formData: FormData,
): Promise<LeadState> {
  const supabase = createAdminClient()

  const trackName = (formData.get('track_name') as string)?.trim()
  const contactName = (formData.get('contact_name') as string)?.trim()
  const email = (formData.get('email') as string)?.trim().toLowerCase()
  const phone = (formData.get('phone') as string)?.trim() || null
  const city = (formData.get('city') as string)?.trim() || null
  const state = (formData.get('state') as string)?.trim() || null
  const packageInterest = (formData.get('package') as string) || null
  const rawMessage = (formData.get('message') as string)?.trim() || null
  const source = (formData.get('source') as string) || null

  if (!trackName || !contactName || !email) {
    return { error: 'Track name, your name, and email are required.' }
  }

  // Prepend package interest into message since leads table has no package column
  const message = packageInterest
    ? `[Package: ${packageInterest}]${rawMessage ? '\n' + rawMessage : ''}`
    : rawMessage

  const { error } = await supabase.from('leads').insert({
    track_name: trackName,
    contact_name: contactName,
    email,
    phone,
    city,
    state,
    message,
    source,
  })

  if (error) {
    console.error('Lead insert error:', error)
    return { error: 'Something went wrong. Please email hello@turn4.live directly.' }
  }

  // TODO: Send email via Resend when integrated
  console.log(`[LEAD] ${contactName} — ${trackName} — ${email} — ${packageInterest ?? 'no package'}`)

  return { success: true }
}
