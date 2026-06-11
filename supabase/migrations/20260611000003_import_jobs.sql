-- Import jobs: tracks bulk import history per tenant.

alter table drivers add column if not exists claim_email text;

create table if not exists import_jobs (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenants(id) on delete cascade,
  uploaded_by uuid not null,
  kind        text not null check (kind in ('drivers', 'events_results')),
  filename    text,
  status      text not null default 'pending'
    check (status in ('pending', 'previewed', 'committed', 'failed')),
  column_map  jsonb not null default '{}'::jsonb,
  summary     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists idx_import_jobs_tenant on import_jobs (tenant_id, created_at desc);

alter table import_jobs enable row level security;

-- Only authenticated users with that tenant's admin membership can access
create policy "tenant_admin_import_jobs"
  on import_jobs for all
  using (
    exists (
      select 1 from tenant_memberships tm
      where tm.tenant_id = import_jobs.tenant_id
        and tm.profile_id = auth.uid()
        and tm.status = 'active'
        and tm.role in ('track_admin', 'staff')
    )
  );
