-- Make n.mckim11@gmail.com the platform super admin (uses existing 'admin' role)
-- Run this in Supabase SQL Editor or via psql with service_role key.
--
-- NOTE: The PostgreSQL UserRole enum has 'admin' (not 'super_admin').
--       'admin' is the platform-level role that grants access to /admin.
--       track_admin is for track owners; they go to /dashboard.

DO $$
DECLARE
  v_user_id uuid;
BEGIN
  -- Look up the auth user
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = 'n.mckim11@gmail.com';

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No auth.users row for n.mckim11@gmail.com — user must sign up first';
  END IF;

  -- Elevate role to admin
  UPDATE profiles
  SET role = 'admin', updated_at = now()
  WHERE id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No profiles row found for user %. Run 003_admin_access_nolan.sql first.', v_user_id;
  END IF;

  -- Remove track memberships — admin doesn't belong to any track
  DELETE FROM memberships WHERE profile_id = v_user_id;

  RAISE NOTICE 'Done — user % is now platform admin', v_user_id;
END $$;

-- Add dual-role columns to profiles so track admins can also be drivers
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_driver boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL;
