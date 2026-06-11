create table if not exists admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null,
  action text not null,
  target_type text,
  target_id uuid,
  before jsonb,
  after jsonb,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_created on admin_audit_log (created_at desc);
create index if not exists idx_audit_target on admin_audit_log (target_type, target_id);
-- No RLS — service role only, never exposed via client
