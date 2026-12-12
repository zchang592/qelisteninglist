-- Only Odyssey data. Requires the existing QE admin RPC.
begin;
create table public.odyssey_study (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision bigint not null default 1,
  updated_at timestamptz not null default now(),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and payload ? 'history' and jsonb_typeof(payload->'history')='array')
);
create table public.odyssey_drafts (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision bigint not null default 1,
  updated_at timestamptz not null default now(),
  payload jsonb not null check (jsonb_typeof(payload)='object' and payload ? 'schema_version')
);
alter table public.odyssey_study enable row level security;
alter table public.odyssey_drafts enable row level security;
revoke all on public.odyssey_study,public.odyssey_drafts from public,anon,authenticated;
grant select,insert(payload),update(payload) on public.odyssey_study,public.odyssey_drafts to authenticated;
create policy odyssey_owner on public.odyssey_study for all to authenticated
 using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy odyssey_editor on public.odyssey_drafts for all to authenticated
 using (user_id=(select auth.uid()) and (select public.am_i_qe_admin()))
 with check (user_id=(select auth.uid()) and (select public.am_i_qe_admin()));
create function public.odyssey_stamp() returns trigger language plpgsql set search_path='' as $$
begin
  new.updated_at=clock_timestamp();
  new.revision=old.revision+1;
  return new;
end $$;
revoke all on function public.odyssey_stamp() from public,anon,authenticated;
create trigger study_revision before update on public.odyssey_study for each row execute function public.odyssey_stamp();
create trigger draft_revision before update on public.odyssey_drafts for each row execute function public.odyssey_stamp();
notify pgrst,'reload schema';
commit;
