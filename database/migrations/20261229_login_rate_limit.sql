create table if not exists public.plotby_login_successes (
  id bigint generated always as identity primary key,
  device_id text not null,
  phone text not null,
  user_id uuid null references auth.users(id) on delete set null,
  logged_in_at timestamptz not null default now()
);

alter table public.plotby_login_successes enable row level security;
create index if not exists plotby_login_successes_device_time_idx
  on public.plotby_login_successes(device_id, logged_in_at desc);

revoke all on public.plotby_login_successes from anon, authenticated;

create or replace function public.consume_plotby_login_allowance(
  p_device_id text,
  p_phone text,
  p_user_id uuid default null
)
returns table(allowed boolean, remaining_seconds integer, successful_logins integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  cutoff timestamptz := now() - interval '6 hours';
  login_count integer;
  oldest_login timestamptz;
begin
  if nullif(trim(p_device_id), '') is null or nullif(trim(p_phone), '') is null then
    raise exception 'device_id and phone are required';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(trim(p_device_id), 0));
  delete from public.plotby_login_successes where logged_in_at < cutoff;

  select count(*)::integer, min(logged_in_at)
    into login_count, oldest_login
    from public.plotby_login_successes
   where device_id = trim(p_device_id)
     and logged_in_at >= cutoff;

  if login_count >= 3 then
    return query select false,
      greatest(0, ceil(extract(epoch from (oldest_login + interval '6 hours' - now())))::integer),
      login_count;
    return;
  end if;

  insert into public.plotby_login_successes(device_id, phone, user_id)
  values (trim(p_device_id), trim(p_phone), p_user_id);

  return query select true, 0, login_count + 1;
end;
$$;

revoke all on function public.consume_plotby_login_allowance(text, text, uuid) from public, anon, authenticated;
grant execute on function public.consume_plotby_login_allowance(text, text, uuid) to service_role;
