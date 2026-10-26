"""Run isolated PostgreSQL policy checks; no production credentials or projects.
Requires local postgres superuser access. Creates/drops only a temporary database.
Auth helper stubs emulate verified claims; this does NOT verify Clerk JWT validation.
"""
from pathlib import Path
import subprocess
import uuid

root = Path(__file__).resolve().parents[1]
database = 'banjobrain_test_' + uuid.uuid4().hex
base = ['psql', '-X', '-h', 'localhost', '-U', 'postgres', '-w', '-v', 'ON_ERROR_STOP=1']

def run(sql, db=database):
    return subprocess.run([*base, '-d', db], input=sql, text=True, capture_output=True)

bootstrap = """
begin;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
end $$;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.jwt() returns jsonb language sql stable as
  'select coalesce(current_setting(''request.jwt.claims'', true), ''{}'')::jsonb';
create function auth.uid() returns uuid language sql stable as
  'select (auth.jwt()->>''sub'')::uuid';
grant usage on schema auth to authenticated, anon;
"""
original = (root / 'migrations/202610230001_completed_sessions.sql').read_text()
cutover = (root / 'migrations/202610260001_clerk_identity.sql').read_text()
deletion = (root / 'migrations/202610260002_account_deletion.sql').read_text()
checks = """
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"user_A"}', true);
insert into public.completed_sessions values
('00000000-0000-0000-0000-000000000001','user_A','fixture',1,now(),1,1);
insert into public.completed_sessions values
('00000000-0000-0000-0000-000000000001','user_A','fixture',1,now(),1,1) on conflict(id) do nothing;
do $$ begin
  if (select count(*) from public.completed_sessions) <> 1 then raise exception 'duplicate retry counted twice'; end if;
  begin
    insert into public.completed_sessions values
    ('00000000-0000-0000-0000-000000000002','user_B','fixture',1,now(),1,1);
    raise exception 'cross-account insert unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
  begin
    update public.completed_sessions set correct = 0;
    raise exception 'client update unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
  begin
    delete from public.completed_sessions;
    raise exception 'client deletion unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"user_B"}', true);
do $$ begin
  if (select count(*) from public.completed_sessions) <> 0 then raise exception 'another account can read results'; end if;
end $$;
insert into public.completed_sessions values
('00000000-0000-0000-0000-000000000002','user_B','fixture',1,now(),0,1);
select set_config('request.jwt.claims', '{"sub":"user_A"}', true);
do $$ begin
  if (select count(*) from public.completed_sessions) <> 1 then raise exception 'owner cannot read own result'; end if;
end $$;
set local role anon;
do $$ begin
  begin
    perform count(*) from public.completed_sessions;
    raise exception 'anonymous read unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select public.request_account_deletion('user_A');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"user_A"}', true);
do $$ begin
  if (select count(*) from public.completed_sessions) <> 0 then raise exception 'deleted account can read'; end if;
  begin
    insert into public.completed_sessions values
    ('00000000-0000-0000-0000-000000000003','user_A','fixture',1,now(),1,1);
    raise exception 'deleted account can upload';
  exception when insufficient_privilege then null; end;
  begin
    perform public.request_account_deletion('user_B');
    raise exception 'client can delete another account';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"user_B"}', true);
do $$ begin
  if (select count(*) from public.completed_sessions) <> 1 then raise exception 'other account was blocked'; end if;
end $$;
reset role;
delete from public.completed_sessions where user_id = 'user_A';
do $$ begin
  if (select count(*) from public.completed_sessions) <> 1 then raise exception 'wrong history purged'; end if;
end $$;
rollback;
"""
created = run(f'create database {database};', 'postgres')
if created.returncode:
    raise SystemExit(created.stderr)
try:
    result = run(bootstrap + original + cutover + deletion + checks)
    if result.returncode:
        raise RuntimeError(result.stderr)
    print('PASS: fresh migrations, owner read, account isolation, denied cross-account insert/update/delete and anonymous read')
    legacy = """
insert into auth.users values ('00000000-0000-0000-0000-000000000001');
insert into public.completed_sessions values
('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','legacy',1,now(),1,1);
"""
    guarded = run(bootstrap + original + legacy + cutover)
    if guarded.returncode == 0 or 'Legacy progress exists' not in guarded.stderr:
        raise RuntimeError('Legacy-data guard did not fail as expected: ' + guarded.stderr)
    print('PASS: occupied database cutover is blocked; deletion blocks stale reads/uploads and arbitrary client deletion')
finally:
    cleanup = run(f'drop database {database};', 'postgres')
    if cleanup.returncode:
        raise RuntimeError('Temporary database cleanup failed: ' + cleanup.stderr)
