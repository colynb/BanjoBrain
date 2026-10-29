import {useEffect,useMemo,useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import {AttemptStore,type AttemptSnapshot} from './attempt-store';
import {createNeckAttempt,validateNeckAttempt,neckNamespace,type NeckAttempt,type NeckPart} from './neck-lesson';
export function useNeckLesson(userId:string,deleting:boolean){
  const store=useMemo(()=>new AttemptStore<NeckAttempt>(userId,AsyncStorage,validateNeckAttempt,neckNamespace,true),[userId]);
  const [snapshot,setSnapshot]=useState<AttemptSnapshot<NeckAttempt>>({attempts:{}}),[ready,setReady]=useState(false),[error,setError]=useState('');
  useEffect(()=>{let live=true;void store.load().then(v=>{if(live){setSnapshot(v);setReady(true);}}).catch(()=>{if(live)setError('Could not read saved lesson progress. Your data is kept. Restart to retry.');});return ()=>{live=false;};},[store,deleting]);
  async function save(a:NeckAttempt){if(deleting)throw Error('Deletion pending');try{setSnapshot(await store.save(a));setError('');}catch(e){setError('Could not save the lesson on this device. Please retry.');throw e;}}
  async function open(part:NeckPart,repeat=false){const fresh=await store.load();if(deleting || fresh.deleting)throw Error('Lesson unavailable');const existing=Object.values(fresh.attempts).filter(a=>a.parameters.part===part && a.status==='in-progress').sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))[0];if(existing && !repeat){setSnapshot(fresh);return existing;}const a=createNeckAttempt(userId,Crypto.randomUUID(),part,new Date().toISOString());await save(a);return a;}
  return {attempts:Object.values(snapshot.attempts).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)),ready,error,save,open};
}
