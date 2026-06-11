-- In-app notifications for follows, claims, and social activity.

create table if not exists notifications (
  id               uuid primary key default gen_random_uuid(),
  recipient_id     uuid not null,               -- auth user id
  kind             text not null,               -- win_from_follow, results_from_follow, claim_approved, claim_rejected, reaction, comment
  actor_id         uuid,                        -- who triggered it (driver/user)
  subject_type     text,                        -- driver|track|event|result
  subject_id       uuid,
  subject_url      text,                        -- relative URL to navigate to
  body             text not null,               -- rendered notification text
  read_at          timestamptz,
  created_at       timestamptz not null default now()
);

create index if not exists idx_notifications_recipient on notifications (recipient_id, created_at desc);
create index if not exists idx_notifications_unread    on notifications (recipient_id, read_at) where read_at is null;

alter table notifications enable row level security;

create policy "own_notifications_select"
  on notifications for select
  using (recipient_id = auth.uid());

create policy "own_notifications_update"
  on notifications for update
  using (recipient_id = auth.uid());
