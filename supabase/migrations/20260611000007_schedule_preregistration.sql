-- Add schedule columns to events
ALTER TABLE events ADD COLUMN IF NOT EXISTS gates_open_at timestamptz;
ALTER TABLE events ADD COLUMN IF NOT EXISTS race_start_at timestamptz;
ALTER TABLE events ADD COLUMN IF NOT EXISTS rescheduled_to_event_id uuid REFERENCES events(id);

-- Pre-registration table
CREATE TABLE IF NOT EXISTS registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL,
  user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'registered'
    CHECK (status IN ('registered', 'cancelled', 'checked_in')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, class_id, driver_id)
);

CREATE INDEX IF NOT EXISTS idx_reg_event ON registrations (event_id, status);
CREATE INDEX IF NOT EXISTS idx_reg_user ON registrations (user_id);

ALTER TABLE registrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own_reg_select" ON registrations FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "own_reg_insert" ON registrations FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "own_reg_update" ON registrations FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "track_admin_reg_select" ON registrations FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM events e
    JOIN tenant_memberships tm ON tm.tenant_id = e.tenant_id
    WHERE e.id = registrations.event_id
      AND tm.profile_id = auth.uid()
      AND tm.status = 'active'
      AND tm.role IN ('track_admin', 'staff')
  )
);
