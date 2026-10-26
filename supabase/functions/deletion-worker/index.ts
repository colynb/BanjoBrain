import { actions, db, json } from '../_shared/runtime.ts';
import { deleteAccount } from '../_shared/deletion.ts';
Deno.serve(async request => {
  const secret = Deno.env.get('DELETION_WORKER_SECRET');
  if (request.method !== 'POST' || !secret || request.headers.get('x-deletion-worker-secret') !== secret) return json({ error: 'Unauthorized' }, 401);
  const { data, error } = await db.from('account_deletion_requests').select('user_id').is('completed_at', null).order('last_attempt_at', { nullsFirst: true }).order('requested_at').limit(5);
  if (error) return json({ error: 'Queue unavailable' }, 503);
  let completed = 0;
  for (const job of data) {
    try {
      const { error: attemptError } = await db.from('account_deletion_requests').update({ last_attempt_at: new Date().toISOString() }).eq('user_id', job.user_id);
      if (attemptError) throw attemptError;
      await deleteAccount(job.user_id, actions); completed++;
    } catch { /* Remains queued for next run. No personal data in logs. */ }
  }
  // Keep tombstones for seven days to block stale JWT uploads; then remove
  // their pseudonymous IDs. Pending jobs are never discarded by this cleanup.
  const cutoff = new Date(Date.now() - 7 * 86400000).toISOString();
  const { error: cleanupError } = await db.from('account_deletion_requests').delete().lt('completed_at', cutoff);
  return json({ checked: data.length, completed, cleanupOk: !cleanupError });
});
