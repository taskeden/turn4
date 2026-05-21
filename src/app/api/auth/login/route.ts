import { createServerClient } from '@supabase/ssr'
import { NextRequest, NextResponse } from 'next/server'

// Route Handler for password login — gives us direct control over Set-Cookie
// headers on the response, bypassing the Next.js server-action redirect pattern
// which was not flushing cookies to the browser in production.
export async function POST(request: NextRequest) {
  const { email, password } = await request.json() as { email: string; password: string }

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 })
  }

  // Build the success response first so we can stamp cookies onto it inside setAll.
  const response = NextResponse.json({ ok: true })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          // Write directly onto the response object — this is a standard HTTP
          // response so Set-Cookie headers are guaranteed to reach the browser.
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, {
              ...options,
              httpOnly: true,
              secure: true,
              sameSite: 'lax',
              path: '/',
            })
            console.log('[api/auth/login] set cookie:', name)
          })
        },
      },
    }
  )

  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    console.log('[api/auth/login] signInWithPassword error:', error.message)
    return NextResponse.json({ error: error.message }, { status: 401 })
  }

  console.log('[api/auth/login] sign-in success for:', email)
  return response
}
