import { useEffect,useMemo,useRef,useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { PlayedStore,type PlayedSnapshot } from './played-store';
import { createAttempt,type WorkoutAttempt } from './played-workout';
export function usePlayedPractice(userId:string,deleting=false){
  const store=useMemo(()=>new PlayedStore(userId,AsyncStorage),[userId]);
  const [snapshot,setSnapshot]=useState<PlayedSnapshot>({attempts:{}}),[ready,setReady]=useState(false),[error,setError]=useState('');
  const live=useRef(true);
  useEffect(()=>{live.current=true;void store.load().then(s=>{if(live.current){setSnapshot(s);setReady(true);setError('');}}).catch(()=>{if(live.current)setError('Could not load saved practice. Your data is kept; restart the app to retry.');});return ()=>{live.current=false;};},[store,deleting]);
  async function save(a:WorkoutAttempt){try{if(deleting)throw new Error('Account deletion pending');const result=await store.save(a);if(live.current){setSnapshot(result);setError('');}}catch(e){if(live.current)setError('Could not save practice on this device. Keep the workout open and retry.');throw e;}}
  async function start(previous?:WorkoutAttempt){if(!ready || deleting || snapshot.deleting)throw new Error('Practice unavailable');const id=Crypto.randomUUID();const a=createAttempt(userId,id,Crypto.randomUUID(),new Date().toISOString(),previous);await save(a);return a;}
  async function resume(id:string){const fresh=await store.load();if(deleting || fresh.deleting || !fresh.attempts[id])throw new Error('Practice unavailable');if(live.current)setSnapshot(fresh);return fresh.attempts[id];}
  const attempts=Object.values(snapshot.attempts).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  return {attempts,ready,error,save,start,resume};
}
