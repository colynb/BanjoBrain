-- Additive migration: do not rewrite the earlier Supabase Auth migration.
-- STOP if legacy data exists. Import users preserving their old IDs as Clerk
-- external_id, then perform a reviewed UUID -> Clerk subject mapping first.
-- This guard intentionally blocks unattended cutover of an occupied database.
do $$
begin
  if exists (select 1 from public.completed_sessions) then
    raise exception 'Legacy progress exists: a reviewed Clerk identity mapping is required before cutover';
  end if;
end $$;

drop policy "Read own sessions" on public.completed_sessions;
drop policy "Insert own sessions" on public.completed_sessions;
alter table public.completed_sessions drop constraint completed_sessions_user_id_fkey;
alter table public.completed_sessions alter column user_id type text using user_id::text;
alter table public.completed_sessions add constraint completed_sessions_clerk_user
  check (user_id ~ '^user_[A-Za-z0-9]+$');
create policy "Read own sessions" on public.completed_sessions for select to authenticated
using ((select auth.jwt()->>'sub') = user_id);
create policy "Insert own sessions" on public.completed_sessions for insert to authenticated
with check ((select auth.jwt()->>'sub') = user_id);
-- No client UPDATE/DELETE grants. Deletion now requires trusted server-side
-- coordination with Clerk; deleting auth.users will no longer cascade progress.
