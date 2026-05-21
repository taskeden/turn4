import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          // In Server Components this throws (read-only) — middleware handles refresh.
          // In Server Actions this succeeds and persists the session cookie.
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch (err) {
            // Only log if we're NOT in a Server Component render (where read-only is expected).
            // Server Actions can legitimately set cookies, so a failure here is a real problem.
            if (process.env.NODE_ENV !== 'production') {
              console.warn('[supabase/server] setAll failed — likely a Server Component render:', err)
            }
          }
        },
      },
    }
  )
}
