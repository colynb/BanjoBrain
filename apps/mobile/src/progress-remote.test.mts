import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { createProgressRemote } from './progress-remote.ts';
const session = { id: 'one', userId: 'user_A', lessonId: 'fixture', contentVersion: 1,
  completedAt: '2026-10-26T12:00:00.000Z', correct: 1, total: 1 };
const row = { id: 'one', user_id: 'user_A', lesson_id: 'fixture', content_version: 1,
  completed_at: '2026-10-26T12:00:00+00:00', correct: 1, total: 1 };
function client(fetcher: typeof fetch) {
  return createClient('https://test.supabase.co', 'public-test-key', { accessToken: async () => 'clerk-test-token', global: { fetch: fetcher } });
}
test('real Supabase query builder sends insert-only retry and verifies the saved row', async () => {
  let inserts = 0;
  const remote = createProgressRemote(client(async (input, init) => {
    const url = new URL(String(input));
    const headers = new Headers(init?.headers);
    assert.equal(headers.get('Authorization'), 'Bearer clerk-test-token');
    if (init?.method === 'POST') {
      inserts++;
      assert.match(headers.get('Prefer') ?? '', /resolution=ignore-duplicates/);
      assert.equal(url.searchParams.get('on_conflict'), 'id');
      assert.equal(JSON.parse(String(init.body)).user_id, 'user_A');
      return new Response(null, { status: 201 });
    }
    assert.equal(url.searchParams.get('user_id'), 'eq.user_A');
    assert.equal(url.searchParams.get('id'), 'eq.one');
    return Response.json(row);
  }));
  await remote.save(session); await remote.save(session);
  assert.equal(inserts, 2);
});
test('conflicting saved result is not acknowledged as a successful upload', async () => {
  const remote = createProgressRemote(client(async (_input, init) => init?.method === 'POST'
    ? new Response(null, { status: 201 }) : Response.json({ ...row, correct: 0 })));
  await assert.rejects(remote.save(session), /Conflicting/);
});
test('server access errors propagate instead of clearing the local queue', async () => {
  const remote = createProgressRemote(client(async () => Response.json({ message: 'denied', code: '42501' }, { status: 403 })));
  await assert.rejects(remote.save(session));
});
