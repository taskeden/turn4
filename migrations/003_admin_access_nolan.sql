-- Link n.mckim11@gmail.com to The Handle as track_admin
-- Run in Supabase SQL Editor (or via psql with service_role key)
-- Safe to re-run: uses ON CONFLICT upserts

DO $$
DECLARE
  v_tenant_id  uuid;
  v_user_id    uuid;
  v_profile_id uuid;
BEGIN
  -- 1. Look up tenant
  SELECT id INTO v_tenant_id
  FROM tenants
  WHERE slug = 'the-handle';

  IF v_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Tenant "the-handle" not found — run 001_the_handle.sql first';
  END IF;

  -- 2. Look up auth user by email
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = 'n.mckim11@gmail.com';

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No auth.users row found for n.mckim11@gmail.com — user must sign up first';
  END IF;

  -- 3. Upsert profile (id matches auth.users.id)
  INSERT INTO profiles (id, tenant_id, role, email, full_name)
  VALUES (v_user_id, v_tenant_id, 'track_admin', 'n.mckim11@gmail.com', 'Nolan McKim')
  ON CONFLICT (id) DO UPDATE
    SET tenant_id  = EXCLUDED.tenant_id,
        role       = EXCLUDED.role,
        email      = EXCLUDED.email,
        full_name  = COALESCE(profiles.full_name, EXCLUDED.full_name),
        updated_at = now();

  v_profile_id := v_user_id;

  -- 4. Ensure an active membership exists so the track selector picks it up
  --    Uses points_license as the most appropriate type for a track admin
  IF NOT EXISTS (
    SELECT 1 FROM memberships
    WHERE tenant_id = v_tenant_id
      AND profile_id = v_profile_id
  ) THEN
    INSERT INTO memberships (
      tenant_id, profile_id, type, status,
      starts_at, expires_at, price_paid
    )
    VALUES (
      v_tenant_id, v_profile_id, 'points_license', 'active',
      '2026-01-01'::timestamptz, '2027-01-01'::timestamptz, 0
    );
  ELSE
    -- Make sure at least one membership is active (in case it was cancelled)
    UPDATE memberships
    SET status = 'active', expires_at = '2027-01-01'::timestamptz, updated_at = now()
    WHERE tenant_id = v_tenant_id
      AND profile_id = v_profile_id
      AND status != 'active';
  END IF;

  RAISE NOTICE 'Done — user=% profile=% tenant=%', v_user_id, v_profile_id, v_tenant_id;
END $$;
