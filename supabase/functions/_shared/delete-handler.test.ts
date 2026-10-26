import { deletionHandler } from './delete-handler.ts';
import type { DeletionActions } from './deletion.ts';
function assert(value: unknown, message: string) { if (!value) throw new Error(message); }
function fixture() {
  const calls: string[] = [];
  const actions: DeletionActions = {
    async enqueue(id) { calls.push(`queue:${id}`); }, async purgeProgress(id) { calls.push(`purge:${id}`); },
    async deleteIdentity(id) { calls.push(`identity:${id}`); }, async finish(id) { calls.push(`done:${id}`); },
  };
  return { actions, calls };
}
function request(body: unknown) { return new Request('https://test/delete-account', { method: 'POST', body: JSON.stringify(body) }); }
Deno.test('unauthenticated request cannot enqueue or delete', async () => {
  const f = fixture(); const handler = deletionHandler(async () => { throw new Error('invalid JWT'); }, f.actions);
  assert((await handler(request({ confirm: true, expectedUserId: 'user_A' }))).status === 401, 'wrong status');
  assert(f.calls.length === 0, 'unauthorized actions');
});
Deno.test('changed account or absent confirmation cannot delete', async () => {
  const f = fixture(); const handler = deletionHandler(async () => 'user_A', f.actions);
  assert((await handler(request({ confirm: true, expectedUserId: 'user_B' }))).status === 409, 'switch not caught');
  assert((await handler(request({ expectedUserId: 'user_A' }))).status === 400, 'confirmation not enforced');
  assert(f.calls.length === 0, 'destruction before confirmation');
});
Deno.test('accepted partial deletion remains queued, completed deletion reports success', async () => {
  const f = fixture(); const handler = deletionHandler(async () => 'user_A', f.actions);
  assert((await handler(request({ confirm: true, expectedUserId: 'user_A' }))).status === 200, 'success missing');
  f.actions.deleteIdentity = async () => { throw new Error('Clerk outage'); };
  assert((await handler(request({ confirm: true, expectedUserId: 'user_A' }))).status === 202, 'durable retry not acknowledged');
  f.actions.enqueue = async () => { throw new Error('database outage'); };
  assert((await handler(request({ confirm: true, expectedUserId: 'user_A' }))).status === 503, 'false acknowledgement');
});
