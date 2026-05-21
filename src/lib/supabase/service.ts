import { createClient as createSupabaseClient } from '@supabase/supabase-js'

// Service role client — bypasses RLS. Server-only. Never expose to the browser.
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !key) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  }

  return createSupabaseClient(url, key, {
    auth: { persistSession: false },
  })
}

// Alias used by dashboard/admin code — same client, clearer name at the call site.
export const createAdminClient = createServiceClient
