import {pitchAt,tuning,type NoteName,type Position} from './pitch-model.ts';
export const neckNamespace='banjobrain.neck.v1';
export const neckLesson={id:'note-locations',version:1,title:'Notes on the neck',description:'Find every note on your banjo, one range at a time.'};
export const chromaticSequence:readonly NoteName[]=['A','A#','B','C','C#','D','D#','E','F','F#','G','G#'];
export const noteDisplay:Record<NoteName,string>={C:'C','C#':'C♯ / D♭',D:'D','D#':'D♯ / E♭',E:'E',F:'F','F#':'F♯ / G♭',G:'G','G#':'G♯ / A♭',A:'A','A#':'A♯ / B♭',B:'B'};
export const neckParts=[{min:0,max:7,title:'Frets 0–7'},{min:8,max:12,title:'Frets 8–12'}] as const;
export type NeckPart=0|1;
export function rangePositions(part:NeckPart):Position[]{const range=neckParts[part];if(!range)throw Error('Unknown lesson part');return ([1,2,3,4,5] as const).flatMap(string=>Array.from({length:range.max-Math.max(range.min,tuning[string].startFret)+1},(_,i)=>({string,fret:Math.max(range.min,tuning[string].startFret)+i})));}
export function noteLocations(part:NeckPart,note:NoteName){return rangePositions(part).filter(p=>pitchAt(p).name===note);}
export type NeckAttempt={id:string;userId:string;workoutId:string;version:number;seed:string;parameters:{part:NeckPart};exerciseIndex:number;exercises:{selections:Position[];reveal:boolean}[];revision:number;elapsedMs:number;startedAt:string;updatedAt:string;completedAt?:string;status:'in-progress'|'completed'};
export function createNeckAttempt(userId:string,id:string,part:NeckPart,now:string):NeckAttempt{const a:NeckAttempt={id,userId,workoutId:neckLesson.id,version:1,seed:id,parameters:{part},exerciseIndex:0,exercises:chromaticSequence.map(()=>({selections:[],reveal:false})),revision:0,elapsedMs:0,startedAt:now,updatedAt:now,status:'in-progress'};validateNeckAttempt(a,userId);return a;}
export function validateNeckAttempt(a:NeckAttempt,userId:string){
  if(!a || !a.id || a.userId!==userId || a.workoutId!==neckLesson.id || a.version!==1 || a.seed!==a.id || !a.parameters || ![0,1].includes(a.parameters.part) || !Number.isInteger(a.exerciseIndex) || a.exerciseIndex<0 || a.exerciseIndex>11 || !Number.isInteger(a.revision) || a.revision<0 || !Number.isFinite(a.elapsedMs) || a.elapsedMs<0 || !Number.isFinite(Date.parse(a.startedAt)) || !Number.isFinite(Date.parse(a.updatedAt)) || Date.parse(a.updatedAt)<Date.parse(a.startedAt) || !Array.isArray(a.exercises) || a.exercises.length!==12 || !['in-progress','completed'].includes(a.status))throw Error('This saved lesson cannot be read. Its data has been kept.');
  const allowed=rangePositions(a.parameters.part);
  if(a.exercises.some(e=>!e || typeof e.reveal!=='boolean' || !Array.isArray(e.selections) || e.selections.some(p=>!p || !allowed.some(v=>v.string===p.string && v.fret===p.fret))))throw Error('Invalid saved fretboard positions');
  if(a.status==='completed' ? a.exerciseIndex!==11 || !a.completedAt || !Number.isFinite(Date.parse(a.completedAt)) : a.completedAt!==undefined)throw Error('Invalid lesson completion');
}
export function editNeckAttempt(a:NeckAttempt,patch:Partial<Pick<NeckAttempt,'exercises'|'elapsedMs'|'exerciseIndex'>>,now:string){validateNeckAttempt(a,a.userId);if(a.status==='completed')throw Error('Completed part is immutable');const next={...a,...patch,revision:a.revision+1,updatedAt:now};validateNeckAttempt(next,a.userId);if(next.elapsedMs<a.elapsedMs)throw Error('Time cannot decrease');return next;}
export function advanceNeck(a:NeckAttempt,ms:number,now:string):NeckAttempt{const next=editNeckAttempt(a,{elapsedMs:ms},now);return a.exerciseIndex<11 ? {...next,exerciseIndex:a.exerciseIndex+1} : {...next,status:'completed',completedAt:now};}
