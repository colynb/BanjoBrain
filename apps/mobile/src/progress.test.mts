import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeSessions, validateSession, type CompletedSession } from './progress.ts';
const session: CompletedSession = { id: 'one', userId: 'alice', lessonId: 'fixture', contentVersion: 1, completedAt: '2026-10-23T12:00:00Z', correct: 2, total: 3 };
test('retries do not double-count; concurrent sessions survive', () => {
  assert.equal(mergeSessions('alice', [session], [session, { ...session, id: 'two' }]).length, 2);
});
test('rejects progress from another account', () => {
  assert.throws(() => mergeSessions('bob', [session]), /another account/);
});
test('rejects conflicting retries instead of silently losing results', () => {
  assert.throws(() => mergeSessions('alice', [session], [{ ...session, correct: 3 }]), /Conflicting/);
});
test('rejects invalid scores and dates', () => {
  assert.throws(() => validateSession({ ...session, correct: 4 }));
  assert.throws(() => validateSession({ ...session, completedAt: 'invalid' }));
});
