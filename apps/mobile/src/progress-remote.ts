import type { SupabaseClient } from '@supabase/supabase-js';
import { mergeSessions, type CompletedSession } from './progress.ts';
import type { ProgressRemote } from './progress-store.ts';

type SessionRow = {
  id: string; user_id: string; lesson_id: string; content_version: number;
  completed_at: string; correct: number; total: number;
};
const columns = 'id,user_id,lesson_id,content_version,completed_at,correct,total';
function fromRow(row: SessionRow): CompletedSession {
  return { id: row.id, userId: row.user_id, lessonId: row.lesson_id, contentVersion: row.content_version,
    completedAt: new Date(row.completed_at).toISOString(), correct: row.correct, total: row.total };
}
export function createProgressRemote(client: SupabaseClient | null): ProgressRemote {
  function configured() {
    if (!client) throw new Error('Progress storage is not configured');
    return client;
  }
  return {
    async save(session) {
      const db = configured();
      const { error } = await db.from('completed_sessions').upsert({
        id: session.id, user_id: session.userId, lesson_id: session.lessonId,
        content_version: session.contentVersion, completed_at: session.completedAt,
        correct: session.correct, total: session.total,
      }, { onConflict: 'id', ignoreDuplicates: true }).abortSignal(AbortSignal.timeout(15000));
      if (error) throw error;
      // A lost acknowledgement can be retried safely. Verify the existing row is
      // exactly this result before removing the local queue entry.
      const { data, error: readError } = await db.from('completed_sessions').select(columns)
        .eq('user_id', session.userId).eq('id', session.id).abortSignal(AbortSignal.timeout(15000)).single();
      if (readError) throw readError;
      mergeSessions(session.userId, [{ ...session, completedAt: new Date(session.completedAt).toISOString() }], [fromRow(data)]);
    },
    async list(userId) {
      const sessions: CompletedSession[] = [];
      // Explicit pagination avoids silently truncating history at the API row limit.
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await configured().from('completed_sessions').select(columns)
          .eq('user_id', userId).order('id').range(offset, offset + 499).abortSignal(AbortSignal.timeout(15000));
        if (error) throw error;
        sessions.push(...data.map(fromRow));
        if (data.length < 500) return mergeSessions(userId, sessions);
      }
    },
  };
}
