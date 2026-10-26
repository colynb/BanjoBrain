-- Private durable queue. Clients can neither read nor enqueue arbitrary identities.
create table public.account_deletion_requests (
  user_id text primary key check (user_id ~ '^user_[A-Za-z0-9]+$'),
  requested_at timestamptz not null default now(),
  completed_at timestamptz,
  last_attempt_at timestamptz
);
alter table public.account_deletion_requests enable row level security;
revoke all on public.account_deletion_requests from anon, authenticated;
grant all on public.account_deletion_requests to service_role;

create function public.progress_account_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists(select 1 from public.account_deletion_requests
    where user_id = (select auth.jwt()->>'sub'));
$$;
revoke all on function public.progress_account_active() from public;
grant execute on function public.progress_account_active() to authenticated;
create policy "Block deletion reads" on public.completed_sessions as restrictive
for select to authenticated using (public.progress_account_active());
create policy "Block deletion writes" on public.completed_sessions as restrictive
for insert to authenticated with check (public.progress_account_active());

-- Serialize inserts and deletion registration for the same account so an
-- in-flight upload cannot commit after its history has been purged.
create function public.guard_progress_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id, 0));
  if exists(select 1 from public.account_deletion_requests where user_id = new.user_id) then
    raise exception 'Account deletion is pending' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.guard_progress_insert() from public;
create trigger guard_progress_insert before insert on public.completed_sessions
for each row execute function public.guard_progress_insert();

create function public.request_account_deletion(target_user text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(target_user, 0));
  insert into public.account_deletion_requests(user_id) values (target_user)
    on conflict(user_id) do nothing;
end $$;
revoke all on function public.request_account_deletion(text) from public, anon, authenticated;
grant execute on function public.request_account_deletion(text) to service_role;
