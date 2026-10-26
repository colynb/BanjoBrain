create table public.completed_sessions (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null check (length(lesson_id) > 0),
  content_version integer not null check (content_version > 0),
  completed_at timestamptz not null,
  correct integer not null check (correct >= 0),
  total integer not null check (total > 0 and correct <= total)
);
create index completed_sessions_user_id on public.completed_sessions(user_id);
alter table public.completed_sessions enable row level security;
revoke all on public.completed_sessions from anon, authenticated;
grant select, insert on public.completed_sessions to authenticated;
create policy "Read own sessions" on public.completed_sessions for select to authenticated
using ((select auth.uid()) = user_id);
create policy "Insert own sessions" on public.completed_sessions for insert to authenticated
with check ((select auth.uid()) = user_id);
-- Sessions are immutable. Retry inserts with ON CONFLICT DO NOTHING.
-- Account deletion is server-side; clients cannot delete individual history rows.
