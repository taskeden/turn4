import { ImageResponse } from 'next/og'
import { createAdminClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ driverId: string }> },
) {
  const { driverId } = await params
  const admin = createAdminClient()

  const [driverRes, carRes] = await Promise.all([
    admin.from('drivers').select('first_name, last_name, city, state').eq('id', driverId).single(),
    admin.from('cars').select('car_number, color').eq('driver_id', driverId).eq('is_primary', true).maybeSingle(),
  ])

  const driver = driverRes.data as { first_name: string; last_name: string; city: string | null; state: string | null } | null
  const car = carRes.data as { car_number: string; color: string | null } | null

  const name = driver ? `${driver.first_name} ${driver.last_name}` : 'Turn4 Driver'
  const number = car?.car_number ?? '?'
  const color = car?.color ?? '#ff5a1f'
  const location = driver ? [driver.city, driver.state].filter(Boolean).join(', ') : ''

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          background: '#1A1A1A',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '60px 80px',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        {/* Left: driver info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '8px',
              background: '#ff5a1f', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '14px', fontWeight: '900', color: '#000',
            }}>T4</div>
            <span style={{ color: '#ff5a1f', fontSize: '16px', fontWeight: '900', letterSpacing: '0.15em' }}>TURN4</span>
          </div>
          <div style={{ fontSize: '56px', fontWeight: '900', color: '#fff', lineHeight: 1, letterSpacing: '-1px' }}>
            {name}
          </div>
          {location && (
            <div style={{ fontSize: '24px', color: '#71717a' }}>{location}</div>
          )}
          <div style={{ fontSize: '20px', color: '#a1a1aa', marginTop: '8px' }}>
            Racing on Turn4
          </div>
        </div>

        {/* Right: big car number */}
        <div style={{
          width: '260px', height: '260px',
          borderRadius: '24px',
          background: `${color}12`,
          border: `3px solid ${color}40`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          <span style={{ fontSize: '140px', fontWeight: '900', color, lineHeight: 1 }}>
            {number}
          </span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
