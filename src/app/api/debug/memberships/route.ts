import { createClient, createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// GET /api/debug/memberships
// Visit this URL in the browser while logged in to see exactly what the server
// sees for the current user's memberships. Uses service role to bypass RLS.
// REMOVE THIS ROUTE before going to real production.
export async function GET() {
  const out: Record<string, unknown> = {}

  // 1. Env vars
  out.env = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'NOT SET',
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ? 'set (hidden)' : 'NOT SET',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'set (hidden)' : 'NOT SET',
  }

  // 2. Current user from session
  try {
    const supabase = await createClient()
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    out.auth = { userId: user?.id ?? null, email: user?.email ?? null, error: authErr?.message ?? null }

    if (!user) {
      return NextResponse.json({ ...out, error: 'Not authenticated' }, { status: 401 })
    }

    // 3. Use service role client for all queries
    const admin = createAdminClient()

    // Profile
    const { data: profile, error: pErr } = await admin
      .from('profiles').select('*').eq('id', user.id).single()
    out.profile = { data: profile, error: pErr?.message ?? null }

    // tenant_memberships — try all rows (no status filter) to see what's there
    const { data: tm, error: tmErr } = await admin
      .from('tenant_memberships').select('*').eq('profile_id', user.id)
    out.tenant_memberships = { data: tm, error: tmErr?.message ?? null, code: tmErr?.code ?? null }

    // tenant_memberships (second pass with no filter — to verify table exists)
    const { data: m, error: mErr } = await admin
      .from('tenant_memberships').select('*').eq('profile_id', user.id)
    out.memberships_check = { data: m, error: mErr?.message ?? null, code: mErr?.code ?? null }

    // tenant_memberships with no filter — see ALL rows (to check if table exists at all)
    const { data: tmAll, error: tmAllErr } = await admin
      .from('tenant_memberships').select('id, profile_id, tenant_id, status').limit(5)
    out.tenant_memberships_sample = { data: tmAll, error: tmAllErr?.message ?? null }

    // Tenants — see what tenants exist at all
    const { data: allTenants, error: tenantsErr } = await admin
      .from('tenants').select('id, name, slug').limit(10)
    out.all_tenants = { data: allTenants, error: tenantsErr?.message ?? null }

  } catch (e) {
    out.caught_error = String(e)
  }

  return NextResponse.json(out, { status: 200 })
}
