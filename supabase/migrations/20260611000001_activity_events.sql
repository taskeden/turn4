-- Activity feed: spine of the public network.
-- Every meaningful event that happens on the platform writes one row.

create table if not exists activity_events (
  id              uuid primary key default gen_random_uuid(),
  verb            text not null,
  actor_driver_id uuid references drivers(id) on delete set null,
  actor_user_id   uuid,
  track_id        uuid references tenants(id) on delete cascade,
  event_id        uuid references events(id) on delete set null,
  headline        text not null,
  payload         jsonb not null default '{}'::jsonb,
  is_public       boolean not null default true,
  occurred_at     timestamptz not null default now(),
  created_at      timestamptz not null default now()
);

create index if not exists idx_activity_occurred  on activity_events (occurred_at desc);
create index if not exists idx_activity_track     on activity_events (track_id, occurred_at desc);
create index if not exists idx_activity_driver    on activity_events (actor_driver_id, occurred_at desc);
create index if not exists idx_activity_verb      on activity_events (verb, occurred_at desc);
create index if not exists idx_activity_public    on activity_events (is_public, occurred_at desc);

-- Enable row-level security
alter table activity_events enable row level security;

-- Public read for is_public rows
create policy "public_read_activity"
  on activity_events for select
  using (is_public = true);

-- Only service role can insert (via server actions)
-- No insert policy for anon/authenticated roles; service_role bypasses RLS.
