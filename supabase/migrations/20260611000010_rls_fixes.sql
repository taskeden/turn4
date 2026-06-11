-- RLS fixes: ensure login and public pages work correctly.
-- Fixes "can't sign back in" by allowing authenticated users to read their own profile.
-- Fixes tenant_memberships self-read so the login page can look up the active tenant.

-- ── profiles ─────────────────────────────────────────────────────────────────
-- Allow every authenticated user to read their own profile row.
-- This is required by the /login page which uses the anon client to fetch the role
-- immediately after signInWithPassword.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'profiles'
      AND policyname = 'own_profile_select'
  ) THEN
    CREATE POLICY "own_profile_select"
      ON public.profiles FOR SELECT
      USING (id = auth.uid());
  END IF;
END $$;

-- ── tenant_memberships ────────────────────────────────────────────────────────
-- Allow each user to read their own membership rows.
-- The /login page reads this (anon client) to set the active_tenant_id cookie.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'tenant_memberships'
      AND policyname = 'own_memberships_select'
  ) THEN
    CREATE POLICY "own_memberships_select"
      ON public.tenant_memberships FOR SELECT
      USING (profile_id = auth.uid());
  END IF;
END $$;

-- ── tenants (public read for public track pages) ──────────────────────────────
-- Public track pages use createAdminClient (service role) so they bypass RLS already.
-- However, the /login page browser client may also read tenants in some code paths.
-- Add a safe public read policy so anon/authenticated users can read active tenants.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'tenants'
      AND policyname = 'public_tenants_select'
  ) THEN
    CREATE POLICY "public_tenants_select"
      ON public.tenants FOR SELECT
      USING (is_active = true);
  END IF;
END $$;

-- ── drivers (public read for public driver profiles) ─────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'drivers'
      AND policyname = 'public_drivers_select'
  ) THEN
    CREATE POLICY "public_drivers_select"
      ON public.drivers FOR SELECT
      USING (is_active = true);
  END IF;
END $$;
