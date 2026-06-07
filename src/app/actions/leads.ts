'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { resend } from '@/lib/resend'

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
    return { error: 'Something went wrong. Please try again.' }
  }

  console.log(`[LEAD] ${contactName} — ${trackName} — ${email} — ${packageInterest ?? 'no package'}`)

  try {
    await resend.emails.send({
      from: 'Turn4 Leads <onboarding@resend.dev>',
      to: 'n.mckim11@gmail.com',
      subject: `New Lead: ${trackName} — ${packageInterest ?? 'no package'}`,
      html: `
        <h2>New Turn4 Website Lead</h2>
        <p><strong>Track:</strong> ${trackName}</p>
        <p><strong>Contact:</strong> ${contactName}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Phone:</strong> ${phone ?? '—'}</p>
        <p><strong>Location:</strong> ${city ?? '—'}, ${state ?? '—'}</p>
        <p><strong>Package Interest:</strong> ${packageInterest ?? '—'}</p>
        <p><strong>Message:</strong> ${rawMessage ?? '—'}</p>
        <p><strong>How they heard:</strong> ${source ?? '—'}</p>
        <p><strong>Submitted:</strong> ${new Date().toLocaleString()}</p>
      `,
    })
  } catch (emailErr) {
    console.error('[LEAD] Resend email failed:', emailErr)
  }

  return { success: true }
}
