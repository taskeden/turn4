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
    <div style="background:#E8651A;border-radius:12px 12px 0 0;padding:24px;text-align:center;">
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
            <td style="padding:6px 0;color:#888;font-size:13px;width:40%;">Car number</td>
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
            <td style="padding:6px 0;color:#E8651A;font-size:13px;font-weight:700;">${feeText} — paid at the gate</td>
          </tr>
        </table>
      </div>

      <div style="background:#E8651A18;border:1px solid #E8651A33;border-radius:8px;padding:14px;margin-bottom:24px;">
        <p style="margin:0;font-size:13px;color:#D4D4D4;line-height:1.5;">
          <strong style="color:#E8651A;">Status: Pending</strong><br>
          Check in at the pit gate when you arrive. Your entry fee will be collected at that time.
        </p>
      </div>

      <div style="text-align:center;">
        <a href="${profileUrl}" style="display:inline-block;background:#E8651A;color:#fff;font-weight:900;font-size:13px;text-decoration:none;padding:12px 28px;border-radius:8px;letter-spacing:0.05em;">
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
      <div style="font-size:11px;font-weight:700;letter-spacing:0.15em;color:#E8651A;text-transform:uppercase;margin-bottom:8px;">New Registration</div>
      <h2 style="margin:0 0 16px;color:#fff;font-size:18px;">${eventName}</h2>
      <table style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="padding:5px 0;color:#888;font-size:13px;width:45%;">Driver</td>
          <td style="padding:5px 0;color:#fff;font-size:13px;font-weight:600;">${driverName}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#888;font-size:13px;">Car number</td>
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
