// Where the student is in each chapter, saved on this device per account. Nothing here is a score.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LState } from './steps';

const fresh = (): LState => ({ step: 0, p: 0, s: null, f: null, msg: null, hint: false });
export const S: Record<string, any> & { last: string; playStyle: string } = {
  last: 'fundamentals', playStyle: 'strum',
  fund: fresh(), fyn: fresh(), scl: fresh(), chd: fresh(), min: fresh(), sev: fresh(), dia: fresh(),
  notes: { note: 'A', reveal: true, tap: null }, scales: { root: 'G', cur: -1, labels: 'num', tap: null, p: 1, msg: null },
};
const LESSON_KEYS = ['fund', 'fyn', 'scl', 'chd', 'min', 'sev', 'dia'];
let key: string | null = null, timer: ReturnType<typeof setTimeout> | undefined;

export async function loadLearn(userId: string) {
  key = `banjobrain:learn:v1:${userId}`;
  for (const k of LESSON_KEYS) S[k] = fresh();
  S.last = 'fundamentals';
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return;
    const saved = JSON.parse(raw) as { last?: string; steps?: Record<string, number>; playStyle?: string };
    if (typeof saved.last === 'string') S.last = saved.last;
    if (typeof saved.playStyle === 'string') S.playStyle = saved.playStyle;
    for (const k of LESSON_KEYS) { const st = saved.steps?.[k]; if (Number.isInteger(st) && st! >= 0) S[k].step = st; }
  } catch { /* Start fresh if the saved place can't be read. */ }
}
export function saveLearn() {
  if (!key) return;
  clearTimeout(timer);
  const k = key;
  timer = setTimeout(() => {
    const steps = Object.fromEntries(LESSON_KEYS.map(x => [x, S[x].step]));
    void AsyncStorage.setItem(k, JSON.stringify({ last: S.last, steps, playStyle: S.playStyle })).catch(() => {});
  }, 400);
}
export async function clearLearn(userId: string) { try { await AsyncStorage.removeItem(`banjobrain:learn:v1:${userId}`); } catch { /* ignore */ } }
