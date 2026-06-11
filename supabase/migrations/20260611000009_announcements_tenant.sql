-- Add tenant_id to announcements so track admins can send track-scoped announcements.
alter table public.announcements add column if not exists tenant_id uuid references public.tenants(id) on delete cascade;
create index if not exists idx_announcements_tenant on public.announcements (tenant_id, created_at desc);
