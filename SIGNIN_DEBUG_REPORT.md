# Sign-In "Nothing Happens" — Debug Report

Date: 2026-06-11

---

## Summary

Three root causes found in `/src/app/(auth)/login/page.tsx`, all fixed. The primary cause (no `try/catch/finally`) is the direct explanation for "nothing happens on mobile."

---

## ISSUE 1 — CRITICAL: No `try/catch/finally` → button stuck forever on any post-auth error

**Symptom:** User taps Sign In on mobile. Button changes to "Signing in…" (disabled). Nothing else ever happens. User cannot retry.

**Root cause:** The entire sign-in handler had no `try/catch` and no `finally` block. After `signInWithPassword` returns a successful session, the handler makes two more network calls (`profiles` read, `tenant_memberships` read). On mobile, where networks are less reliable, either of those can throw a `FetchError` or `TypeError` instead of returning gracefully. When that throw is unhandled:
- `setLoading(false)` never fires
- The button stays permanently disabled, showing "Signing in…"
- No error message appears
- The user cannot retry (button is disabled)

This is precisely "nothing happens."

**Fix:** Wrapped the entire handler body in `try/catch/finally`. The `finally` block calls `setLoading(false)` unconditionally. The `catch` block sets a "Network error — check your connection and try again." error message.

**Before:**
```js
async function handleLogin(e) {
  setLoading(true)
  // ... no try/catch, no finally
  // if anything throws here, setLoading(false) never runs
  window.location.href = '/dashboard'
}
```

**After:**
```js
async function handleLogin(e) {
  setLoading(true)
  try {
    // all network calls
    window.location.assign('/dashboard')
  } catch {
    setError('Network error — check your connection and try again.')
  } finally {
    setLoading(false)
  }
}
```

**Verification:** With this fix, any thrown exception (network failure, JS error) will show a visible error and reset the button. The button can never get permanently stuck.

---

## ISSUE 2 — HIGH: Missing `autoComplete` attributes → password manager autofill broken on mobile

**Symptom:** User has password saved in iOS Keychain or a password manager. Taps the autofill suggestion. Form appears filled but tap on Sign In does nothing or fails with wrong credentials.

**Root cause:** The email and password inputs had no `autoComplete` attribute and no `name` attribute. Mobile browsers use these to identify fields for autofill. Without them:
- iOS Keychain and password managers may not offer to fill the fields at all
- When they do fill, some managers bypass the React `onChange` event, leaving React state as `''` even though the DOM value is populated
- `signInWithPassword({ email: '', password: '' })` returns "Invalid login credentials" — which WAS shown, but the user sees it as "my saved password doesn't work"

**Fix:** Added `name="email"` + `autoComplete="email"` and `name="password"` + `autoComplete="current-password"` to both inputs. These are the same attributes used in the (working) admin login form.

---

## ISSUE 3 — MEDIUM: No input trimming → trailing whitespace from autofill causes silent "wrong password"

**Symptom:** User types or autofills their email, sign-in fails with wrong credentials, but they're confident the password is right.

**Root cause:** Mobile keyboards and autofill systems often append a trailing space to email addresses (e.g., `"user@example.com "`). Supabase `signInWithPassword` treats `"user@example.com "` and `"user@example.com"` as different emails. The account doesn't exist with the trailing space, so it returns "Invalid login credentials." The user sees a wrong-password error for a correct password.

**Fix:** Added `email.trim()` and `password.trim()` before calling `signInWithPassword`. Empty-after-trim check short-circuits with a clear message.

---

## ISSUE 4 — MEDIUM: Cryptic error messages for known failure modes

**Root cause:** Supabase returns raw technical error strings like `"Invalid login credentials"` and `"Email not confirmed"`. "Email not confirmed" gives no path forward — the user doesn't know what to do.

**Fix:** Added specific message mapping:
- `"email not confirmed"` → `"Please confirm your email before signing in. Check your inbox for a confirmation link."`
- `"invalid login credentials"` / `"invalid credentials"` → `"Incorrect email or password. Please try again."`
- All others → raw message as fallback

---

## ISSUE 5 — LOW: `window.location.href` vs `window.location.assign`

Changed all navigation to `window.location.assign()`. Functionally identical for this use case but semantically correct (assign navigates; href assignment is a side-effect of the property setter). Minor.

---

## What Was NOT the Cause

- **RLS self-read** — already fixed by migration 10. Was causing wrong-page routing after successful login, not the "nothing happens" symptom.
- **Proxy/middleware cookie wiring** — correct, no changes needed.
- **iOS Safari SameSite cookie** — the `active_tenant_id` cookie uses `SameSite=Lax` without `Secure`, which is fine for HTTPS (Secure controls sending, not setting). Not blocking.

---

## Files Changed

| File | Change |
|------|--------|
| `src/app/(auth)/login/page.tsx` | try/catch/finally, autoComplete attrs, input trim, better error messages |

---

## Build Status

```
✓ Compiled successfully in 14.7s
```

---

## Verification Checklist

- [ ] Wrong password → shows "Incorrect email or password" immediately, button resets
- [ ] Unconfirmed email → shows confirmation message, button resets
- [ ] Network error mid-flight → shows "Network error", button resets (not stuck)
- [ ] Password manager autofill on iOS → fields fill correctly, form submits
- [ ] Valid track_admin → lands on /dashboard
- [ ] Valid driver → lands on /my-profile
- [ ] Button never permanently disabled after any failure
