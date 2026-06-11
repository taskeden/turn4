-- Reactions and comments on activity feed items.

create table if not exists reactions (
  id                uuid primary key default gen_random_uuid(),
  activity_event_id uuid not null references activity_events(id) on delete cascade,
  user_id           uuid not null,
  kind              text not null check (kind in ('fire', 'checkered', 'trophy', 'goat', 'salute')),
  created_at        timestamptz not null default now(),
  unique (activity_event_id, user_id, kind)
);

create index if not exists idx_reactions_event on reactions (activity_event_id);
create index if not exists idx_reactions_user  on reactions (user_id);

alter table reactions enable row level security;

create policy "reactions_public_read"  on reactions for select using (true);
create policy "reactions_own_insert"   on reactions for insert with check (user_id = auth.uid());
create policy "reactions_own_delete"   on reactions for delete using (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists comments (
  id                uuid primary key default gen_random_uuid(),
  activity_event_id uuid not null references activity_events(id) on delete cascade,
  user_id           uuid not null,
  body              text not null,
  created_at        timestamptz not null default now(),
  deleted_at        timestamptz
);

create index if not exists idx_comments_event on comments (activity_event_id, created_at);
create index if not exists idx_comments_user  on comments (user_id);

alter table comments enable row level security;

create policy "comments_public_read"
  on comments for select
  using (deleted_at is null);

create policy "comments_own_insert"
  on comments for insert
  with check (user_id = auth.uid());

create policy "comments_own_delete"
  on comments for delete
  using (user_id = auth.uid());

-- Admins can soft-delete any comment (set deleted_at) via service role — no RLS needed for that path
