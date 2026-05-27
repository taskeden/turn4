import { ImageResponse } from 'next/og'
import { createAdminClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ tenantId: string }> },
) {
  const { tenantId } = await params
  const admin = createAdminClient()

  const [tenantRes, classesRes, driverCountRes] = await Promise.all([
    admin.from('tenants').select('name, city, state, primary_color, description').eq('id', tenantId).single(),
    admin.from('classes').select('name').eq('tenant_id', tenantId).eq('status', 'active').order('sort_order').limit(6),
    admin.from('driver_track_history').select('*', { count: 'exact', head: true }).eq('tenant_id', tenantId),
  ])

  const tenant = tenantRes.data as {
    name: string; city: string | null; state: string | null
    primary_color: string | null; description: string | null
  } | null

  const trackName = (tenant?.name as string) ?? 'Turn4 Track'
  const color = (tenant?.primary_color as string | null) ?? '#E8651A'
  const location = tenant ? [tenant.city, tenant.state].filter(Boolean).join(', ') : ''
  const classes = ((classesRes.data ?? []) as { name: string }[]).map(c => c.name)
  const driverCount = driverCountRes.count ?? 0

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          background: '#111111',
          display: 'flex',
          fontFamily: 'system-ui, sans-serif',
          overflow: 'hidden',
        }}
      >
        {/* Color accent bar */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '6px', background: color }} />

        {/* Left content */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, padding: '56px 64px' }}>
          {/* Turn4 badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '8px',
              background: '#E8651A', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '13px', fontWeight: '900', color: '#000',
            }}>T4</div>
            <span style={{ color: '#E8651A', fontSize: '14px', fontWeight: '900', letterSpacing: '0.14em', textTransform: 'uppercase' }}>
              TURN4
            </span>
          </div>

          {/* Track name */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ fontSize: '64px', fontWeight: '900', color: '#fff', lineHeight: 1, letterSpacing: '-1.5px' }}>
              {trackName}
            </div>
            {location && (
              <div style={{ fontSize: '26px', color: '#71717a' }}>{location}</div>
            )}
          </div>

          {/* Stats + classes */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {driverCount > 0 && (
              <div style={{ fontSize: '18px', color: '#a1a1aa' }}>
                <span style={{ color: '#fff', fontWeight: '800' }}>{driverCount}</span> drivers on Turn4
              </div>
            )}
            {classes.length > 0 && (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {classes.map((cls, i) => (
                  <div key={i} style={{
                    paddingLeft: '14px', paddingRight: '14px', paddingTop: '7px', paddingBottom: '7px',
                    borderRadius: '999px',
                    background: `${color}18`,
                    border: `1.5px solid ${color}40`,
                    fontSize: '15px', fontWeight: '700', color,
                  }}>
                    {cls}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: track color block */}
        <div style={{
          width: '320px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          background: `linear-gradient(135deg, ${color}20 0%, ${color}08 60%, transparent 100%)`,
        }}>
          <div style={{
            width: '180px', height: '180px',
            borderRadius: '24px',
            background: `${color}15`,
            border: `3px solid ${color}40`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <span style={{ fontSize: '72px', fontWeight: '900', color, lineHeight: 1 }}>
              {trackName.split(' ').map((w: string) => w[0]).join('').slice(0, 3).toUpperCase()}
            </span>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
