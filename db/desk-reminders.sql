-- Apply only after desk-cloud.sql. Push endpoints and auth secrets are private.
grant select on table public.desk_workspaces to service_role;
create table if not exists public.desk_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null check (length(endpoint) between 16 and 2048),
  p256dh text not null check (length(p256dh) between 85 and 90),
  auth text not null check (length(auth) between 20 and 24),
  created_at timestamptz not null default now(),
  unique (owner_id, endpoint)
);
alter table public.desk_push_subscriptions enable row level security;
revoke all on table public.desk_push_subscriptions from public, anon, authenticated;
grant select,insert,update,delete on table public.desk_push_subscriptions to authenticated;
grant select,delete on table public.desk_push_subscriptions to service_role;
drop policy if exists "owner manages desk push subscriptions" on public.desk_push_subscriptions;
create policy "owner manages desk push subscriptions" on public.desk_push_subscriptions
for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create table if not exists public.desk_push_receipts (
  subscription_id uuid not null references public.desk_push_subscriptions(id) on delete cascade,
  occurrence_tag text not null check (length(occurrence_tag) between 15 and 240),
  claimed_at timestamptz not null default now(),
  primary key (subscription_id, occurrence_tag)
);
alter table public.desk_push_receipts enable row level security;
revoke all on table public.desk_push_receipts from public, anon, authenticated;
grant select,insert,delete on table public.desk_push_receipts to service_role;
create index if not exists desk_push_receipts_claimed_at on public.desk_push_receipts (claimed_at);

