-- Deployment draft. Apply to a dedicated Supabase test project before production.
begin;
create schema if not exists desk_private;
revoke all on schema desk_private from public, anon, authenticated;
grant usage on schema desk_private to authenticated;

create table if not exists public.desk_cloud_owners (
 owner_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.desk_cloud_owners enable row level security;
revoke all on public.desk_cloud_owners from public, anon, authenticated;
grant select on public.desk_cloud_owners to authenticated;
create policy desk_cloud_owner_self on public.desk_cloud_owners for select to authenticated
 using (owner_id=(select auth.uid()));

create table if not exists public.desk_workspaces (
 owner_id uuid primary key references public.desk_cloud_owners(owner_id) on delete cascade,
 revision integer not null check (revision>0 and revision<2147483647),
 updated_at timestamptz not null default now(),
 snapshot jsonb not null check (jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=3500000)
);
alter table public.desk_workspaces enable row level security;
revoke all on public.desk_workspaces from public, anon, authenticated;
grant select on public.desk_workspaces to authenticated, service_role;
create policy desk_cloud_workspace_self on public.desk_workspaces for select to authenticated
 using (owner_id=(select auth.uid()));

create table if not exists public.desk_cloud_backups (
 owner_id uuid not null references public.desk_cloud_owners(owner_id) on delete cascade,
 revision integer not null check (revision>0),
 updated_at timestamptz not null,
 captured_at timestamptz not null default now(),
 snapshot jsonb not null,
 primary key (owner_id,revision)
);
alter table public.desk_cloud_backups enable row level security;
revoke all on public.desk_cloud_backups from public, anon, authenticated;
grant select on public.desk_cloud_backups to authenticated;
create policy desk_cloud_backup_self on public.desk_cloud_backups for select to authenticated
 using (owner_id=(select auth.uid()));

-- Only this narrowly scoped function can mutate snapshots/backups. The caller
-- never supplies an owner identifier, and ownership is checked unconditionally.
create or replace function desk_private.save_workspace(expected_revision integer,new_snapshot jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid := auth.uid();
 previous public.desk_workspaces%rowtype;
 next_revision integer;
 saved_at timestamptz := clock_timestamp();
begin
 if uid is null or not exists(select 1 from public.desk_cloud_owners where owner_id=uid) then
  raise insufficient_privilege using message='Desk owner required';
 end if;
 if expected_revision is null or expected_revision<0 or expected_revision>=2147483646
    or new_snapshot is null or jsonb_typeof(new_snapshot)<>'object'
    or octet_length(new_snapshot::text)>3500000 then
  raise invalid_parameter_value using message='Invalid workspace snapshot';
 end if;
 -- Lock owner even when no workspace exists: two first imports cannot race.
 perform 1 from public.desk_cloud_owners where owner_id=uid for update;
 select * into previous from public.desk_workspaces where owner_id=uid;
 if coalesce(previous.revision,0)<>expected_revision then
  return jsonb_build_object('conflict',true,'revision',coalesce(previous.revision,0));
 end if;
 if previous.snapshot=new_snapshot then
  return jsonb_build_object('revision',previous.revision,'updatedAt',previous.updated_at);
 end if;
 next_revision:=expected_revision+1;
 if previous.revision is not null then
  insert into public.desk_cloud_backups(owner_id,revision,updated_at,snapshot)
  values(uid,previous.revision,previous.updated_at,previous.snapshot);
 end if;
 insert into public.desk_workspaces(owner_id,revision,updated_at,snapshot)
 values(uid,next_revision,saved_at,new_snapshot)
 on conflict (owner_id) do update set revision=excluded.revision,updated_at=excluded.updated_at,snapshot=excluded.snapshot;
 delete from public.desk_cloud_backups where owner_id=uid and revision<next_revision-20;
 return jsonb_build_object('revision',next_revision,'updatedAt',saved_at);
end;
$$;
revoke all on function desk_private.save_workspace(integer,jsonb) from public, anon, authenticated;
grant execute on function desk_private.save_workspace(integer,jsonb) to authenticated;

create or replace function public.desk_save_workspace(expected_revision integer,new_snapshot jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select desk_private.save_workspace(expected_revision,new_snapshot);
$$;
revoke all on function public.desk_save_workspace(integer,jsonb) from public, anon, authenticated;
grant execute on function public.desk_save_workspace(integer,jsonb) to authenticated;
commit;
