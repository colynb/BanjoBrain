// Run from repository root with Node --env-file=apps/mobile/.env
// --env-file=apps/mobile/.env.local. Never prints secret values.
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
const ref = 'lrtcwwxpitewiwoozwgj';
const issuer = 'https://singular-tick-4907.clerk.accounts.dev';
const clerkKey = process.env.CLERK_SECRET_KEY;
const password = process.env.SUPABASE_DB_PASSWORD || process.env.SUPBASE_DB_PASSWORD;
if (!clerkKey || !password) throw new Error('Clerk backend key and database password are required');
if (!clerkKey.startsWith('sk_test_')) throw new Error('This deployment script targets development only');
const env = { ...process.env, SUPABASE_DB_PASSWORD: password };
function run(command, args, extra = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout: 120000, env, ...extra });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0) throw new Error(`${command} failed; no secret values logged`);
}
// Migrations were reviewed/tested. No reset or deletion of user records occurs.
run('supabase', ['db', 'push', '--yes']);
const workerSecret = randomBytes(32).toString('hex');
const temp = mkdtempSync(join(tmpdir(), 'banjobrain-deletion-'));
try {
  const secretsFile = join(temp, 'secrets.env');
  writeFileSync(secretsFile, `CLERK_SECRET_KEY=${clerkKey}\nCLERK_ISSUER=${issuer}\nDELETION_WORKER_SECRET=${workerSecret}\n`, { mode: 0o600 });
  run('supabase', ['secrets', 'set', '--project-ref', ref, '--env-file', secretsFile]);
} finally { rmSync(temp, { recursive: true, force: true }); }
run('supabase', ['functions', 'deploy', 'deletion-worker', '--project-ref', ref, '--use-api']);
const uri = new URL(readFileSync('supabase/.temp/pooler-url', 'utf8').trim());
const sql = `
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
do $$ declare secret_id uuid; begin
  select id into secret_id from vault.secrets where name = 'banjobrain_deletion_worker' limit 1;
  if secret_id is null then
    perform vault.create_secret('${workerSecret}', 'banjobrain_deletion_worker');
  else perform vault.update_secret(secret_id, '${workerSecret}'); end if;
end $$;
select cron.schedule('banjobrain-deletion-retry', '*/5 * * * *', $job$
  select net.http_post(
    url := 'https://${ref}.supabase.co/functions/v1/deletion-worker',
    headers := jsonb_build_object('Content-Type','application/json',
      'x-deletion-worker-secret',(select decrypted_secret from vault.decrypted_secrets where name = 'banjobrain_deletion_worker')),
    body := '{}'::jsonb,
    timeout_milliseconds := 10000
  );
$job$);
select jobname, schedule, active from cron.job where jobname = 'banjobrain-deletion-retry';
`;
run('psql', ['-X', '-w', '-v', 'ON_ERROR_STOP=1'], {
  input: sql,
  env: { ...env, PGHOST: uri.hostname, PGUSER: decodeURIComponent(uri.username), PGDATABASE: uri.pathname.slice(1),
    PGPORT: uri.port || '5432', PGPASSWORD: password, PGSSLMODE: 'require', PGCONNECT_TIMEOUT: '10' },
});
const response = await fetch(`https://${ref}.supabase.co/functions/v1/deletion-worker`, {
  method: 'POST', headers: { 'x-deletion-worker-secret': workerSecret }, signal: AbortSignal.timeout(30000),
});
if (!response.ok) throw new Error(`Worker verification failed: HTTP ${response.status}`);
const body = await response.json();
console.log(`Worker verified: ${body.checked} queued requests checked.`);
run('supabase', ['functions', 'deploy', 'delete-account', '--project-ref', ref, '--use-api']);
for (const token of [null, 'deliberately-invalid-token']) {
  const denied = await fetch(`https://${ref}.supabase.co/functions/v1/delete-account`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ confirm: true, expectedUserId: 'user_notreal' }), signal: AbortSignal.timeout(15000),
  });
  if (denied.status !== 401) throw new Error(`Unauthorized request was not denied: HTTP ${denied.status}`);
  console.log(`PASS: ${token ? 'invalid-token' : 'anonymous'} deletion request denied`);
}
console.log('Development deletion endpoint and five-minute retry schedule deployed. No account deletion was requested by this script.');
