-- Follow system: one table for following drivers and tracks.

create table if not exists follows (
  id               uuid primary key default gen_random_uuid(),
  follower_user_id uuid not null,
  followable_type  text not null check (followable_type in ('driver', 'track')),
  followable_id    uuid not null,
  created_at       timestamptz not null default now(),
  unique (follower_user_id, followable_type, followable_id)
);

create index if not exists idx_follows_target   on follows (followable_type, followable_id);
create index if not exists idx_follows_follower on follows (follower_user_id);

alter table follows enable row level security;

-- Users can only see, add, and remove their own follow rows
create policy "own_follows_select"
  on follows for select
  using (follower_user_id = auth.uid());

create policy "own_follows_insert"
  on follows for insert
  with check (follower_user_id = auth.uid());

create policy "own_follows_delete"
  on follows for delete
  using (follower_user_id = auth.uid());
