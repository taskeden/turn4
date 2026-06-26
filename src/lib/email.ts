import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = process.env.RESEND_FROM_EMAIL ?? 'noreply@turn4.live'
const FROM_DISPLAY = `Turn4 <${FROM}>`

export async function sendRegistrationConfirmation({
  to,
  driverName,
  carNumber,
  className,
  eventName,
  eventDate,
  entryFee,
  trackName,
  trackSlug,
  eventSlug,
}: {
  to: string
  driverName: string
  carNumber: string
  className: string
  eventName: string
  eventDate: string | null
  entryFee: number | null
  trackName: string
  trackSlug: string
  eventSlug: string
}) {
  const feeText = entryFee != null ? `$${entryFee.toFixed(2)}` : '$30.00'
  const dateText = eventDate ?? 'Date TBD'
  const profileUrl = `https://www.turn4.live/${trackSlug}`

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#1A1A1A;font-family:system-ui,-apple-system,sans-serif;">
  <div style="max-width:520px;margin:0 auto;padding:32px 16px;">
    <div style="background:#ff5a1f;border-radius:12px 12px 0 0;padding:24px;text-align:center;">
      <div style="font-size:11px;font-weight:900;letter-spacing:0.18em;color:rgba(255,255,255,0.7);text-transform:uppercase;margin-bottom:4px;">TURN4</div>
      <div style="font-size:22px;font-weight:900;color:#fff;line-height:1.1;">You&apos;re Registered!</div>
    </div>
    <div style="background:#242424;border-radius:0 0 12px 12px;padding:28px;">
      <p style="color:#D4D4D4;font-size:15px;margin:0 0 20px;">
        Hey ${driverName} — you&apos;re confirmed for <strong style="color:#fff;">${eventName}</strong>.
      </p>

      <div style="background:#1A1A1A;border-radius:10px;padding:20px;margin-bottom:20px;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:6px 0;color:#888;font-size:13px;width:40%;">Kart number</td>
            <td style="padding:6px 0;color:#fff;font-size:15px;font-weight:900;">#${carNumber}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#888;font-size:13px;">Class</td>
            <td style="padding:6px 0;color:#fff;font-size:13px;">${className}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#888;font-size:13px;">Event date</td>
            <td style="padding:6px 0;color:#fff;font-size:13px;">${dateText}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#888;font-size:13px;">Entry fee</td>
            <td style="padding:6px 0;color:#ff5a1f;font-size:13px;font-weight:700;">${feeText} — paid at the gate</td>
          </tr>
        </table>
      </div>

      <div style="background:#ff5a1f18;border:1px solid #ff5a1f33;border-radius:8px;padding:14px;margin-bottom:24px;">
        <p style="margin:0;font-size:13px;color:#D4D4D4;line-height:1.5;">
          <strong style="color:#ff5a1f;">Status: Pending</strong><br>
          Check in at the pit gate when you arrive. Your entry fee will be collected at that time.
        </p>
      </div>

      <div style="text-align:center;">
        <a href="${profileUrl}" style="display:inline-block;background:#ff5a1f;color:#fff;font-weight:900;font-size:13px;text-decoration:none;padding:12px 28px;border-radius:8px;letter-spacing:0.05em;">
          View Track Page →
        </a>
      </div>

      <p style="margin:24px 0 0;color:#555;font-size:11px;text-align:center;">
        ${trackName} · Powered by Turn4
      </p>
    </div>
  </div>
</body>
</html>`

  try {
    await resend.emails.send({
      from: FROM_DISPLAY,
      to: [to],
      subject: `Registration confirmed — ${eventName}`,
      html,
    })
  } catch {
    // Email failures are non-fatal
  }
}

export async function sendNewRegistrationAlert({
  to,
  driverName,
  carNumber,
  className,
  eventName,
  driverCity,
  driverState,
  phone,
}: {
  to: string
  driverName: string
  carNumber: string
  className: string
  eventName: string
  driverCity: string | null
  driverState: string | null
  phone: string | null
}) {
  const hometown = [driverCity, driverState].filter(Boolean).join(', ') || 'Unknown'

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#1A1A1A;font-family:system-ui,-apple-system,sans-serif;">
  <div style="max-width:480px;margin:0 auto;padding:32px 16px;">
    <div style="background:#242424;border-radius:12px;padding:24px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.15em;color:#ff5a1f;text-transform:uppercase;margin-bottom:8px;">New Registration</div>
      <h2 style="margin:0 0 16px;color:#fff;font-size:18px;">${eventName}</h2>
      <table style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="padding:5px 0;color:#888;font-size:13px;width:45%;">Driver</td>
          <td style="padding:5px 0;color:#fff;font-size:13px;font-weight:600;">${driverName}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#888;font-size:13px;">Kart number</td>
          <td style="padding:5px 0;color:#fff;font-size:15px;font-weight:900;">#${carNumber}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#888;font-size:13px;">Class</td>
          <td style="padding:5px 0;color:#fff;font-size:13px;">${className}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#888;font-size:13px;">Hometown</td>
          <td style="padding:5px 0;color:#D4D4D4;font-size:13px;">${hometown}</td>
        </tr>
        ${phone ? `<tr>
          <td style="padding:5px 0;color:#888;font-size:13px;">Phone</td>
          <td style="padding:5px 0;color:#D4D4D4;font-size:13px;">${phone}</td>
        </tr>` : ''}
      </table>
    </div>
  </div>
</body>
</html>`

  try {
    await resend.emails.send({
      from: FROM_DISPLAY,
      to: [to],
      subject: `New registration: ${driverName} #${carNumber} — ${eventName}`,
      html,
    })
  } catch {
    // Non-fatal
  }
}

export interface FeatureWinner {
  className: string
  driverName: string
  carNumber: string
  position: number // their own finishing position (for personalized emails)
}

export async function sendResultsPosted({
  to,
  driverName,
  driverPosition,
  driverClass,
  winners,
  eventName,
  eventDate,
  trackName,
  trackSlug,
  eventId,
}: {
  to: string
  driverName: string
  driverPosition: number | null
  driverClass: string | null
  winners: { className: string; driverName: string; carNumber: string }[]
  eventName: string
  eventDate: string | null
  trackName: string
  trackSlug: string
  eventId: string
}) {
  const dateText = eventDate
    ? new Date(`${eventDate}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    : ''
  const resultsUrl = `https://www.turn4.live/${trackSlug}/results/${eventId}`

  const posLabel = (p: number) => {
    if (p === 1) return '1st'
    if (p === 2) return '2nd'
    if (p === 3) return '3rd'
    return `${p}th`
  }

  const myResultHtml = driverPosition != null ? `
    <div style="background:#ff5a1f18;border:1px solid #ff5a1f33;border-radius:10px;padding:16px;margin-bottom:20px;">
      <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#ff5a1f;">Your Result</p>
      <p style="margin:0;font-size:22px;font-weight:900;color:#fff;">${posLabel(driverPosition)}</p>
      ${driverClass ? `<p style="margin:4px 0 0;font-size:13px;color:#888;">${driverClass}</p>` : ''}
    </div>` : ''

  const winnersHtml = winners.map(w => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #222;">
        <span style="font-size:12px;color:#888;">${w.className}</span>
      </td>
      <td style="padding:8px 0;border-bottom:1px solid #222;text-align:right;">
        <span style="font-size:15px;font-weight:900;color:#F5C518;">#${w.carNumber}</span>
        <span style="font-size:14px;font-weight:700;color:#fff;margin-left:8px;">${w.driverName}</span>
      </td>
    </tr>`).join('')

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#1A1A1A;font-family:system-ui,-apple-system,sans-serif;">
  <div style="max-width:520px;margin:0 auto;padding:32px 16px;">
    <div style="background:#111;border-bottom:3px solid #ff5a1f;border-radius:12px 12px 0 0;padding:24px;text-align:center;">
      <div style="font-size:11px;font-weight:900;letter-spacing:0.18em;color:#ff5a1f;text-transform:uppercase;margin-bottom:6px;">TURN4 · ${trackName}</div>
      <div style="font-size:24px;font-weight:900;color:#fff;line-height:1.1;">Official Results</div>
      <div style="font-size:14px;color:#888;margin-top:6px;">${eventName}${dateText ? ` &middot; ${dateText}` : ''}</div>
    </div>

    <div style="background:#1E1E1E;border-radius:0 0 12px 12px;padding:28px;">
      <p style="color:#D4D4D4;font-size:15px;margin:0 0 20px;">
        Hey ${driverName} — the official results are in for <strong style="color:#fff;">${eventName}</strong>.
      </p>

      ${myResultHtml}

      ${winners.length > 0 ? `
      <div style="background:#111;border-radius:10px;padding:16px 20px;margin-bottom:24px;">
        <p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#888;">Feature Winners</p>
        <table style="width:100%;border-collapse:collapse;">
          ${winnersHtml}
        </table>
      </div>` : ''}

      <div style="text-align:center;">
        <a href="${resultsUrl}" style="display:inline-block;background:#ff5a1f;color:#fff;font-weight:900;font-size:14px;text-decoration:none;padding:14px 32px;border-radius:8px;letter-spacing:0.04em;">
          View Full Results →
        </a>
      </div>

      <p style="margin:24px 0 0;color:#444;font-size:11px;text-align:center;">
        ${trackName} · Powered by Turn4 · <a href="https://www.turn4.live" style="color:#555;text-decoration:none;">turn4.live</a>
      </p>
    </div>
  </div>
</body>
</html>`

  try {
    await resend.emails.send({
      from: FROM_DISPLAY,
      to: [to],
      subject: `Results posted — ${eventName} at ${trackName}`,
      html,
    })
  } catch {
    // Non-fatal
  }
}

export async function sendCustomNotification({
  to,
  subject,
  message,
  eventName,
  trackName,
  trackSlug,
}: {
  to: string[]
  subject: string
  message: string
  eventName: string
  trackName: string
  trackSlug: string
}) {
  const trackUrl = `https://www.turn4.live/${trackSlug}`
  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#1A1A1A;font-family:system-ui,-apple-system,sans-serif;">
  <div style="max-width:520px;margin:0 auto;padding:32px 16px;">
    <div style="background:#242424;border-radius:12px;padding:28px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.15em;color:#ff5a1f;text-transform:uppercase;margin-bottom:6px;">
        ${trackName}
      </div>
      <h2 style="margin:0 0 16px;color:#fff;font-size:20px;font-weight:900;">${eventName}</h2>
      <p style="margin:0 0 24px;color:#D4D4D4;font-size:15px;line-height:1.6;">${message}</p>
      <div style="text-align:center;">
        <a href="${trackUrl}" style="display:inline-block;background:#ff5a1f;color:#fff;font-weight:900;font-size:13px;text-decoration:none;padding:12px 28px;border-radius:8px;">
          Visit Track Page →
        </a>
      </div>
      <p style="margin:24px 0 0;color:#444;font-size:11px;text-align:center;">Powered by Turn4</p>
    </div>
  </div>
</body>
</html>`

  if (to.length === 0) return { sent: 0 }
  let sent = 0
  // Send in batches of 50 to stay within rate limits
  for (let i = 0; i < to.length; i += 50) {
    const batch = to.slice(i, i + 50)
    try {
      await resend.emails.send({
        from: FROM_DISPLAY,
        to: batch,
        subject,
        html,
      })
      sent += batch.length
    } catch {
      // Non-fatal per batch
    }
  }
  return { sent }
}
