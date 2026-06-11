-- Profile claims: drivers who don't have a profile yet can be claimed by users.

create table if not exists profile_claims (
  id                 uuid primary key default gen_random_uuid(),
  driver_id          uuid not null references drivers(id) on delete cascade,
  requesting_user_id uuid not null,
  status             text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  decided_by         uuid,
  decided_at         timestamptz,
  created_at         timestamptz not null default now()
);

-- Only one pending claim per driver at a time
create unique index if not exists uniq_active_claim
  on profile_claims (driver_id) where status = 'pending';

create index if not exists idx_claims_user   on profile_claims (requesting_user_id, created_at desc);
create index if not exists idx_claims_driver on profile_claims (driver_id, status);

alter table profile_claims enable row level security;

-- Claimant reads/creates their own claims
create policy "own_claims_select"
  on profile_claims for select
  using (requesting_user_id = auth.uid());

create policy "own_claims_insert"
  on profile_claims for insert
  with check (requesting_user_id = auth.uid());

-- Track admins can read all claims for drivers at their track
create policy "track_admin_claims_select"
  on profile_claims for select
  using (
    exists (
      select 1 from drivers d
      join driver_track_history dth on dth.driver_id = d.id
      join tenant_memberships tm on tm.tenant_id = dth.tenant_id
      where d.id = profile_claims.driver_id
        and tm.profile_id = auth.uid()
        and tm.status = 'active'
        and tm.role in ('track_admin', 'staff')
    )
  );

-- Track admins can update (approve/reject) claims
create policy "track_admin_claims_update"
  on profile_claims for update
  using (
    exists (
      select 1 from drivers d
      join driver_track_history dth on dth.driver_id = d.id
      join tenant_memberships tm on tm.tenant_id = dth.tenant_id
      where d.id = profile_claims.driver_id
        and tm.profile_id = auth.uid()
        and tm.status = 'active'
        and tm.role in ('track_admin', 'staff')
    )
  );
