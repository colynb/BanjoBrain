import { deleteAccount, type DeletionActions } from './deletion.ts';
function assert(condition: unknown, message: string) { if (!condition) throw new Error(message); }
Deno.test('deletion ordering registers upload block before removing anything', async () => {
  const calls: string[] = [];
  const actions: DeletionActions = {
    async enqueue(id) { calls.push(`queue:${id}`); },
    async purgeProgress(id) { calls.push(`progress:${id}`); },
    async deleteIdentity(id) { calls.push(`identity:${id}`); },
    async finish(id) { calls.push(`done:${id}`); },
  };
  await deleteAccount('user_A', actions);
  assert(JSON.stringify(calls) === JSON.stringify(['queue:user_A','progress:user_A','identity:user_A','progress:user_A','done:user_A']), 'Unsafe deletion order');
});
Deno.test('failure at every step can be retried without losing the request', async () => {
  for (const failure of ['queue', 'progress', 'identity', 'done']) {
    let queued = false; let deleted = false; let finished = false; let shouldFail = true;
    const maybeFail = (step: string) => { if (step === failure && shouldFail) { shouldFail = false; throw new Error('interrupted'); } };
    const actions: DeletionActions = {
      async enqueue() { maybeFail('queue'); queued = true; },
      async purgeProgress() { assert(queued, 'destruction before durable request'); maybeFail('progress'); },
      async deleteIdentity() { maybeFail('identity'); deleted = true; },
      async finish() { assert(deleted, 'completion before identity deletion'); maybeFail('done'); finished = true; },
    };
    try { await deleteAccount('user_A', actions); throw new Error('Expected failure'); } catch (error) { assert((error as Error).message === 'interrupted', 'Wrong failure'); }
    assert(!finished, 'Failed request marked complete');
    await deleteAccount('user_A', actions);
    assert(finished, 'Retry did not finish');
  }
});
Deno.test('invalid identity cannot enqueue or delete anything', async () => {
  const forbidden = async () => { throw new Error('must not run'); };
  try { await deleteAccount('../another-account', { enqueue: forbidden, purgeProgress: forbidden, deleteIdentity: forbidden, finish: forbidden }); throw new Error('Expected rejection'); }
  catch (error) { assert((error as Error).message === 'Invalid account', 'Wrong rejection'); }
});
