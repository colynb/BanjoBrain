export type CompletedSession = {
  id: string;
  userId: string;
  lessonId: string;
  contentVersion: number;
  completedAt: string;
  correct: number;
  total: number;
};

export function validateSession(session: CompletedSession): void {
  if (!session.id || !session.userId || !session.lessonId ||
      !Number.isInteger(session.contentVersion) || session.contentVersion < 1 ||
      !Number.isInteger(session.total) || session.total < 1 ||
      !Number.isInteger(session.correct) || session.correct < 0 ||
      session.correct > session.total || !Number.isFinite(Date.parse(session.completedAt))) {
    throw new Error('Invalid completed session');
  }
}

// Session IDs are immutable. A retry must carry the original payload.
export function mergeSessions(userId: string, ...sources: CompletedSession[][]): CompletedSession[] {
  const sessions = new Map<string, CompletedSession>();
  for (const session of sources.flat()) {
    validateSession(session);
    if (session.userId !== userId) throw new Error('Progress belongs to another account');
    const previous = sessions.get(session.id);
    if (previous && (Object.keys(previous) as (keyof CompletedSession)[]).some(key => previous[key] !== session[key])) {
      throw new Error('Conflicting session retry');
    }
    sessions.set(session.id, session);
  }
  return [...sessions.values()].sort((a, b) => a.completedAt.localeCompare(b.completedAt) || a.id.localeCompare(b.id));
}
