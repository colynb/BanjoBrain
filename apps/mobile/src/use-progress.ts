import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';
import {AttemptStore} from './attempt-store';
import {validateNeckAttempt,neckNamespace,type NeckAttempt} from './neck-lesson';
import { PlayedStore } from './played-store';
import { ProgressStore, type ProgressSnapshot } from './progress-store';
import { createProgressRemote } from './progress-remote';
import type { CompletedSession } from './progress';
import type { Workout } from './workout';

export function useProgress(userId: string, client: SupabaseClient | null) {
  const store = useMemo(() => new ProgressStore(userId, AsyncStorage, createProgressRemote(client)), [userId, client]);
  const [snapshot, setSnapshot] = useState<ProgressSnapshot>({ sessions: [], pending: [] });
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('Loading saved progress…');
  const [busy, setBusy] = useState(false);
  const mounted = useRef(false);
  const running = useRef(false);
  const sync = useCallback(async (completion?: CompletedSession) => {
    if (running.current) return;
    running.current = true;
    if (mounted.current) setBusy(true);
    let locallySaved = !completion;
    try {
      const local = completion ? await store.complete(completion) : await store.load();
      locallySaved = true;
      if (!mounted.current) return;
      setSnapshot(local); setReady(true);
      if (local.deleting) { setStatus('Account deletion started. Progress uploads are paused.'); return; }
      setStatus(local.pending.length ? 'Saved on this device. Syncing…' : 'Checking cloud progress…');
      const result = await store.sync();
      if (mounted.current) { setSnapshot(result); setStatus('Synced'); }
    } catch {
      if (mounted.current) {
        if (!locallySaved) setStatus('Could not save on this device. Try saving again.');
        else setStatus('Could not sync. Any pending saves remain on this device. Retry when connected.');
      }
    } finally {
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  }, [store]);
  useEffect(() => {
    mounted.current = true;
    void sync();
    const timer = setInterval(() => { void sync(); }, 30000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') void sync(); });
    return () => { mounted.current = false; clearInterval(timer); listener.remove(); };
  }, [sync]);
  async function saveWorkout(workout: Workout) {
    if (running.current) throw new Error('Wait for the current save to finish, then try again.');
    running.current = true;
    if (mounted.current) setBusy(true);
    try {
      const result = await store.saveWorkout(workout);
      if (mounted.current) setSnapshot(result);
    } finally {
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  async function pauseForDeletion() {
    await new AttemptStore<NeckAttempt>(userId,AsyncStorage,validateNeckAttempt,neckNamespace,true).eraseForDeletion();
    await new PlayedStore(userId,AsyncStorage).eraseForDeletion();
    const result = await store.pauseForDeletion();
    if (mounted.current) setSnapshot(result);
  }
  async function clearDeleted() {
    await new AttemptStore<NeckAttempt>(userId,AsyncStorage,validateNeckAttempt,neckNamespace,true).eraseForDeletion();
    await new PlayedStore(userId,AsyncStorage).eraseForDeletion();
    const result = await store.clearDeleted();
    if (mounted.current) setSnapshot(result);
  }
  return { snapshot, ready, status, busy, sync, pauseForDeletion, clearDeleted, saveWorkout };
}
