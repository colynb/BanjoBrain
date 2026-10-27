import { mergeSessions, type CompletedSession } from './progress.ts';
import type { Workout } from './workout';

export const TEST_LESSON_ID = '__development_sync_check__';
export interface ProgressStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
export interface ProgressRemote {
  save(session: CompletedSession): Promise<void>;
  list(userId: string): Promise<CompletedSession[]>;
}
export type ProgressSnapshot = { sessions: CompletedSession[]; pending: string[]; deleting?: boolean; workout?: Workout };
// One lock per account across remounts; never let a late network response overwrite
// a newly queued completion or a newer controller's cache.
const locks = new Map<string, Promise<unknown>>();

export class ProgressStore {
  private readonly key: string;
  private userId: string;
  private storage: ProgressStorage;
  private remote: ProgressRemote;
  constructor(userId: string, storage: ProgressStorage, remote: ProgressRemote) {
    this.userId = userId; this.storage = storage; this.remote = remote;
    this.key = `banjobrain.progress.v1.${userId}`;
  }
  private serial<T>(operation: () => Promise<T>): Promise<T> {
    const previous = locks.get(this.key) ?? Promise.resolve();
    const task = previous.catch(() => undefined).then(operation);
    locks.set(this.key, task);
    void task.finally(() => { if (locks.get(this.key) === task) locks.delete(this.key); }).catch(() => undefined);
    return task;
  }
  private async read(): Promise<ProgressSnapshot> {
    const raw = await this.storage.getItem(this.key);
    if (!raw) return { sessions: [], pending: [] };
    const data = JSON.parse(raw);
    if (!Array.isArray(data.sessions) || !Array.isArray(data.pending)) throw new Error('Invalid saved progress');
    const sessions = mergeSessions(this.userId, data.sessions);
    if (!data.pending.every((id: unknown) => typeof id === 'string' && sessions.some(session => session.id === id))) {
      throw new Error('Invalid pending progress');
    }
    if (data.deleting !== undefined && typeof data.deleting !== 'boolean') throw new Error('Invalid deletion state');
    if (data.workout && (data.workout.userId !== this.userId || !data.workout.sessionId || !data.workout.lessonId)) throw new Error('Invalid saved workout');
    return { ...(data.workout ? { workout: data.workout } : {}), sessions, pending: [...new Set<string>(data.pending)], ...(data.deleting ? { deleting: true } : {}) };
  }
  private async write(snapshot: ProgressSnapshot) {
    await this.storage.setItem(this.key, JSON.stringify(snapshot));
  }
  load() { return this.serial(() => this.read()); }
  saveWorkout(workout: Workout) {
    return this.serial(async () => {
      const snapshot = await this.read();
      if (snapshot.deleting || workout.userId !== this.userId) throw new Error('Workout is unavailable for this account');
      if (snapshot.workout && snapshot.workout.sessionId !== workout.sessionId) throw new Error('Resume the unfinished workout first');
      snapshot.workout = workout;
      await this.write(snapshot);
      return snapshot;
    });
  }
  pauseForDeletion() {
    return this.serial(async () => {
      // Explicit permanent-deletion confirmation authorizes local erasure even
      // if the network later fails. The marker survives restarts without history.
      const snapshot: ProgressSnapshot = { sessions: [], pending: [], deleting: true };
      await this.write(snapshot);
      return snapshot;
    });
  }
  clearDeleted() {
    return this.serial(async () => {
      // Retain only a local upload block; all practice/cache/queue data is erased.
      const snapshot: ProgressSnapshot = { sessions: [], pending: [], deleting: true };
      await this.write(snapshot);
      return snapshot;
    });
  }
  complete(session: CompletedSession) {
    return this.serial(async () => {
      const snapshot = await this.read();
      if (snapshot.deleting) throw new Error('Account deletion pending');
      const exists = snapshot.sessions.some(item => item.id === session.id);
      snapshot.sessions = mergeSessions(this.userId, snapshot.sessions, [session]);
      if (!exists) snapshot.pending.push(session.id);
      if (snapshot.workout?.sessionId === session.id) delete snapshot.workout;
      await this.write(snapshot); // No network upload before durable local save.
      return snapshot;
    });
  }
  sync() {
    return this.serial(async () => {
      const snapshot = await this.read();
      if (snapshot.deleting) throw new Error('Account deletion pending');
      for (const id of [...snapshot.pending]) {
        const session = snapshot.sessions.find(item => item.id === id)!;
        await this.remote.save(session);
        snapshot.pending = snapshot.pending.filter(item => item !== id);
        await this.write(snapshot);
      }
      // Only merge after a successful full read; failures retain the local cache.
      snapshot.sessions = mergeSessions(this.userId, snapshot.sessions, await this.remote.list(this.userId));
      await this.write(snapshot);
      return snapshot;
    });
  }
}
