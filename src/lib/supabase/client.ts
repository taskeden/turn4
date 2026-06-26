'use client'

import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

// Dedicated client for the password-reset flow. Uses the IMPLICIT flow instead
// of PKCE so the recovery link carries the session in the URL hash itself — this
// makes reset work across devices (request on a laptop, open the email on a
// phone). The default PKCE flow ties the link to the browser that requested it.
export function createResetClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { flowType: 'implicit', detectSessionInUrl: true } }
  )
}
