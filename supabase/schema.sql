-- VarahaCraft Supabase migration schema
-- Run once in Supabase SQL Editor before enabling the Supabase provider.
create table if not exists public.vc_records (
  path text primary key check (length(path) between 1 and 512),
  value jsonb not null,
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.vc_records enable row level security;
revoke all on public.vc_records from anon, authenticated;
grant all on public.vc_records to service_role;

create or replace function public.vc_record_put(
  p_path text, p_value jsonb, p_expected_revision bigint default null
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare changed integer;
begin
  if p_path is null or length(p_path) < 1 or length(p_path) > 512 then
    raise exception 'invalid record path';
  end if;
  if p_expected_revision is null then
    insert into public.vc_records(path,value,revision,updated_at)
    values(p_path,p_value,1,now())
    on conflict(path) do nothing;
  else
    update public.vc_records
       set value=p_value, revision=revision+1, updated_at=now()
     where path=p_path and revision=p_expected_revision;
  end if;
  get diagnostics changed = row_count;
  return changed = 1;
end;
$$;
revoke all on function public.vc_record_put(text,jsonb,bigint) from public, anon, authenticated;
grant execute on function public.vc_record_put(text,jsonb,bigint) to service_role;

create or replace function public.vc_record_delete(p_path text)
returns boolean language plpgsql security definer set search_path=public as $$
declare changed integer;
begin
 delete from public.vc_records where path=p_path;
 get diagnostics changed = row_count;
 return changed=1;
end;
$$;
revoke all on function public.vc_record_delete(text) from public, anon, authenticated;
grant execute on function public.vc_record_delete(text) to service_role;
