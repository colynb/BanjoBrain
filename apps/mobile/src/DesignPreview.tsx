// Development-only shell harness. No authentication or cloud writes.
// Legacy lessons use memory; played workouts persist under an isolated preview account.
import { Platform } from 'react-native';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Introduction } from './Introduction';
import { MobileExperience } from './MobileExperience';
import type { ProgressSnapshot } from './progress-store';
import type { CompletedSession } from './progress';
import type { Workout } from './workout';
export function DesignPreview() {
  const [entered,setEntered]=useState(false);
  const [snapshot,setSnapshot]=useState<ProgressSnapshot>({sessions:[],pending:[]});
  const fixture=Platform.OS==='web' && typeof window!=='undefined' ? new URLSearchParams(window.location.search).get('practice-fixture') : null;
  const userId='user_visual_preview'+(fixture && /^[a-z0-9-]{1,40}$/i.test(fixture) ? `_${fixture}` : '');
  const progress={snapshot,ready:true,busy:false,status:'Preview only',
    sync:async(completion?:CompletedSession)=>{if(completion)setSnapshot(value=>({sessions:[...value.sessions.filter(item=>item.id!==completion.id),completion],pending:[]}));},
    saveWorkout:async(workout:Workout)=>setSnapshot(value=>({...value,workout})),
    pauseForDeletion:async()=>{},clearDeleted:async()=>{},
  };
  return <SafeAreaView style={{flex:1,width:'100%',maxWidth:390,alignSelf:'center',backgroundColor:'#F7F1E5'}}>{entered ? <MobileExperience userId={userId} email="Preview account" progress={progress} getToken={async()=>null} signOut={()=>{}} busy={false} preview /> : <Introduction onSignIn={()=>setEntered(true)} preview />}</SafeAreaView>;
}
