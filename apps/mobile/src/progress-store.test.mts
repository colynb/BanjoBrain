import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ProgressStore, TEST_LESSON_ID, type ProgressStorage, type ProgressRemote } from './progress-store.ts';
import type { CompletedSession } from './progress.ts';
const result: CompletedSession = { id: 'one', userId: 'user_A', lessonId: TEST_LESSON_ID,
  contentVersion: 1, completedAt: '2026-10-26T12:00:00.000Z', correct: 1, total: 1 };
function memory(): ProgressStorage {
  const values = new Map<string, string>();
  return { async getItem(key) { return values.get(key) ?? null; }, async setItem(key, value) { values.set(key, value); } };
}
function cloud() {
  const rows = new Map<string, CompletedSession>();
  let offline = false;
  let loseAck = false;
  const remote: ProgressRemote = {
    async save(session) {
      if (offline) throw new Error('offline');
      rows.set(session.id, session);
      if (loseAck) { loseAck = false; throw new Error('ack lost'); }
    },
    async list(userId) {
      if (offline) throw new Error('offline');
      return [...rows.values()].filter(row => row.userId === userId);
    },
  };
  return { rows, remote, goOffline(value: boolean) { offline = value; }, loseNextAck() { loseAck = true; } };
}
test('offline result survives restart and recovers on another device', async () => {
  const disk = memory(); const server = cloud();
  const first = new ProgressStore('user_A', disk, server.remote);
  server.goOffline(true);
  await first.complete(result);
  await assert.rejects(first.sync());
  const restarted = new ProgressStore('user_A', disk, server.remote);
  assert.deepEqual((await restarted.load()).pending, ['one']);
  server.goOffline(false);
  assert.deepEqual((await restarted.sync()).pending, []);
  const secondDevice = new ProgressStore('user_A', memory(), server.remote);
  assert.deepEqual((await secondDevice.sync()).sessions, [result]);
});
test('lost network acknowledgement retries one immutable ID without duplicates', async () => {
  const server = cloud(); const store = new ProgressStore('user_A', memory(), server.remote);
  await store.complete(result); server.loseNextAck();
  await assert.rejects(store.sync());
  assert.equal((await store.load()).pending.length, 1);
  await store.sync(); await store.sync();
  assert.equal(server.rows.size, 1);
  assert.equal((await store.load()).pending.length, 0);
});
test('accounts do not share local queues or results', async () => {
  const disk = memory(); const server = cloud();
  const a = new ProgressStore('user_A', disk, server.remote);
  const b = new ProgressStore('user_B', disk, server.remote);
  await a.complete(result);
  assert.deepEqual(await b.sync(), { sessions: [], pending: [] });
  await assert.rejects(b.complete(result), /another account/);
  assert.equal((await a.load()).pending.length, 1);
});
test('concurrent completions across controllers cannot overwrite each other', async () => {
  const disk = memory(); const server = cloud();
  const a = new ProgressStore('user_A', disk, server.remote);
  const b = new ProgressStore('user_A', disk, server.remote);
  await Promise.all([a.complete(result), b.complete({ ...result, id: 'two' })]);
  const snapshot = await a.sync();
  assert.equal(snapshot.sessions.length, 2); assert.equal(server.rows.size, 2);
});
test('failed local storage never uploads a completion', async () => {
  const server = cloud();
  const store = new ProgressStore('user_A', { async getItem() { return null; }, async setItem() { throw new Error('disk full'); } }, server.remote);
  await assert.rejects(store.complete(result), /disk full/);
  assert.equal(server.rows.size, 0);
});
test('corrupt local data is reported, never replaced with an empty history', async () => {
  const server = cloud();
  const store = new ProgressStore('user_A', { async getItem() { return '{broken'; }, async setItem() { throw new Error('must not overwrite'); } }, server.remote);
  await assert.rejects(store.sync(), SyntaxError);
  assert.equal(server.rows.size, 0);
});
test('deletion pauses uploads across restart and clears cached/pending progress', async () => {
  const disk = memory(); const server = cloud();
  const store = new ProgressStore('user_A', disk, server.remote);
  await store.complete(result);
  await store.pauseForDeletion();
  const restarted = new ProgressStore('user_A', disk, server.remote);
  assert.equal((await restarted.load()).deleting, true);
  await assert.rejects(restarted.sync(), /deletion pending/);
  await assert.rejects(restarted.complete({ ...result, id: 'two' }), /deletion pending/);
  assert.equal(server.rows.size, 0);
  await restarted.clearDeleted();
  assert.deepEqual(await store.load(), { sessions: [], pending: [], deleting: true });
});
test('deleting one account does not clear a different account cache', async () => {
  const disk = memory(); const server = cloud();
  const a = new ProgressStore('user_A', disk, server.remote);
  const b = new ProgressStore('user_B', disk, server.remote);
  await b.complete({ ...result, userId: 'user_B', id: 'two' });
  await a.pauseForDeletion(); await a.clearDeleted();
  assert.equal((await b.load()).sessions.length, 1);
});
test('unfinished workout resumes on this device and completes atomically once', async () => {
  const disk=memory(); const server=cloud();
  const store=new ProgressStore('user_A',disk,server.remote);
  await store.saveWorkout({sessionId:result.id,userId:result.userId,lessonId:result.lessonId,version:1,phase:'quiz',questionIndex:0,answers:[0]});
  const restarted=new ProgressStore('user_A',disk,server.remote);
  assert.deepEqual((await restarted.load()).workout?.answers,[0]);
  await restarted.complete(result); await restarted.complete(result);
  const saved=await restarted.load();
  assert.equal(saved.workout,undefined);assert.equal(saved.sessions.length,1);assert.equal(saved.pending.length,1);
  const other=new ProgressStore('user_B',disk,server.remote);
  assert.equal((await other.load()).workout,undefined);
});
