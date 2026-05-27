'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = process.env.RESEND_FROM_EMAIL ?? 'noreply@turn4.live'
const FROM_DISPLAY = `Turn4 <${FROM}>`

export type NotificationType = 'rainout' | 'postponed' | 'reminder' | 'results' | 'custom'

export async function notifyEventDrivers(
  eventId: string,
  type: NotificationType,
  customMessage?: string,
): Promise<{ sent: number; error?: string }> {
  const supabase = createAdminClient()
  const tenantId = await getActiveTenantId()

  // Verify this event belongs to this tenant
  const { data: event } = await supabase
    .from('events')
    .select('id, name, start_date, slug')
    .eq('id', eventId)
    .eq('tenant_id', tenantId)
    .single()

  if (!event) return { sent: 0, error: 'Event not found' }

  const { data: tenant } = await supabase
    .from('tenants')
    .select('name, slug')
    .eq('id', tenantId)
    .single()

  const trackName = (tenant?.name as string) ?? 'Your track'
  const eventName = event.name as string
  const eventDate = event.start_date
    ? new Date(event.start_date as string).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    : 'TBD'

  // Fetch all entries with email from notes
  const { data: entries } = await supabase
    .from('entries')
    .select('notes, drivers(first_name, last_name)')
    .eq('event_id', eventId)
    .neq('status', 'cancelled')

  // Extract emails from notes JSON
  const recipients: { email: string; name: string }[] = []
  for (const entry of entries ?? []) {
    const notes = entry.notes as string | null
    if (!notes) continue
    try {
      const parsed = JSON.parse(notes) as Record<string, unknown>
      const email = parsed.email as string | null
      if (email && email.includes('@')) {
        const driverRaw = entry.drivers as unknown
        const driverArr = Array.isArray(driverRaw) ? driverRaw : driverRaw ? [driverRaw] : []
        const driver = (driverArr[0] ?? null) as Record<string, unknown> | null
        const name = driver ? `${driver.first_name} ${driver.last_name}` : 'Driver'
        if (!recipients.find(r => r.email === email)) {
          recipients.push({ email, name })
        }
      }
    } catch {
      // malformed notes — skip
    }
  }

  if (recipients.length === 0) {
    return { sent: 0, error: 'No drivers have provided email addresses for this event' }
  }

  const { subject, headline, body } = buildMessage(type, eventName, eventDate, trackName, customMessage)

  const html = buildHtml({ headline, body, trackName, eventName, subject, accentColor: '#E8651A' })

  let sent = 0
  const BATCH = 50
  for (let i = 0; i < recipients.length; i += BATCH) {
    const batch = recipients.slice(i, i + BATCH)
    await Promise.all(
      batch.map(async ({ email, name }) => {
        try {
          await resend.emails.send({
            from: FROM_DISPLAY,
            to: [email],
            subject,
            html: html.replace('{{NAME}}', name),
          })
          sent++
        } catch {
          // individual send failure — continue
        }
      })
    )
  }

  return { sent }
}

function buildMessage(
  type: NotificationType,
  eventName: string,
  eventDate: string,
  trackName: string,
  custom?: string,
): { subject: string; headline: string; body: string } {
  switch (type) {
    case 'rainout':
      return {
        subject: `CANCELLED — ${eventName}`,
        headline: 'Event Cancelled',
        body: `<strong>${eventName}</strong> scheduled for <strong>${eventDate}</strong> has been cancelled due to weather conditions. We apologize for the inconvenience and hope to see you at the next event.<br><br>${custom ?? ''}`,
      }
    case 'postponed':
      return {
        subject: `POSTPONED — ${eventName}`,
        headline: 'Event Postponed',
        body: `<strong>${eventName}</strong> originally scheduled for <strong>${eventDate}</strong> has been postponed. We will send updated date information as soon as it is confirmed.<br><br>${custom ?? ''}`,
      }
    case 'reminder':
      return {
        subject: `Reminder — ${eventName} is ${eventDate}`,
        headline: "See You at the Track!",
        body: `Just a reminder that <strong>${eventName}</strong> is coming up on <strong>${eventDate}</strong> at ${trackName}. Check in at the pit gate when you arrive.<br><br>${custom ?? ''}`,
      }
    case 'results':
      return {
        subject: `Official results posted — ${eventName}`,
        headline: 'Results Are In',
        body: `The official results for <strong>${eventName}</strong> have been posted. Visit your track page to see full standings and results.${custom ? `<br><br>${custom}` : ''}`,
      }
    case 'custom':
      return {
        subject: `${trackName} — ${eventName}`,
        headline: trackName,
        body: custom ?? '',
      }
  }
}

function buildHtml({ headline, body, trackName, eventName, subject, accentColor }: {
  headline: string; body: string; trackName: string; eventName: string; subject: string; accentColor: string
}) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#1A1A1A;font-family:system-ui,-apple-system,sans-serif;">
  <div style="max-width:520px;margin:0 auto;padding:32px 16px;">
    <div style="background:${accentColor};border-radius:12px 12px 0 0;padding:20px 24px;">
      <div style="font-size:10px;font-weight:700;letter-spacing:0.15em;color:rgba(255,255,255,0.7);text-transform:uppercase;margin-bottom:3px;">${trackName}</div>
      <div style="font-size:20px;font-weight:900;color:#fff;">${headline}</div>
    </div>
    <div style="background:#242424;border-radius:0 0 12px 12px;padding:24px;">
      <p style="color:#D4D4D4;font-size:14px;line-height:1.6;margin:0 0 16px;">Dear {{NAME}},</p>
      <p style="color:#D4D4D4;font-size:14px;line-height:1.6;margin:0 0 20px;">${body}</p>
      <p style="margin:20px 0 0;color:#555;font-size:11px;text-align:center;">
        ${trackName} · Powered by Turn4
      </p>
    </div>
  </div>
</body>
</html>`
}
