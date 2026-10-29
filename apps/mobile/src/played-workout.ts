import { pitchAt, positionsFor, samePosition, playablePosition, type NoteName, type Position, type BanjoString } from './pitch-model.ts';
export type ExerciseTemplate={id:string;kind:'find'|'find-another'|'alternate'|'transfer'|'rhythm'};
export type WorkoutDefinition={id:string;version:number;title:string;description:string;objective:string;exercises:readonly ExerciseTemplate[];generator:{maxFret:number;notes:readonly NoteName[]}};
export const sameNoteWorkout:WorkoutDefinition={
  id:'find-the-same-note',version:1,title:'Find the Same Note',
  description:'Pick up your banjo. Find the same note name in different places, then move between them in rhythm.',
  objective:'Five played exercises · about five minutes · open G tuning',
  exercises:[{id:'first-note',kind:'find'},{id:'another-position',kind:'find-another'},{id:'switch-positions',kind:'alternate'},{id:'another-note',kind:'transfer'},{id:'in-rhythm',kind:'rhythm'}],
  generator:{maxFret:7,notes:['A','B','C','D','E','F','G']},
};
export type ExerciseState={selectedString?:BanjoString;selections:Position[];exampleVisible:boolean;helpOpen:boolean};
export type WorkoutAttempt={
  id:string;userId:string;workoutId:string;version:number;seed:string;
  parameters:{firstNote:NoteName;secondNote:NoteName;firstPair:Position[];secondPair:Position[]};
  exerciseIndex:number;exercises:ExerciseState[];elapsedMs:number;paused:boolean;bpm:number;subdivisions?:boolean;
  startedAt:string;updatedAt:string;completedAt?:string;status:'in-progress'|'completed';revision:number;
};
export type PracticeHistory={attemptId:string;workoutId:string;completedAt:string;elapsedMs:number};
function hash(seed:string){let n=2166136261;for(const c of seed)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
export function eligibleNotes(){return sameNoteWorkout.generator.notes.filter(n=>positionsFor(n,sameNoteWorkout.generator.maxFret).length>=2);}
export function createAttempt(userId:string,id:string,seed:string,now:string,previous?:WorkoutAttempt):WorkoutAttempt {
  if(!userId || !id || !seed || !Number.isFinite(Date.parse(now)))throw new Error('Invalid attempt identity');
  if(previous){validateAttempt(previous,userId);if(previous.id===id)throw new Error('Repeat needs a fresh attempt ID');if(previous.status!=='completed')throw new Error('Repeat a completed workout');}
  const notes=eligibleNotes();
  const firstChoices=notes.filter(n=>n!==previous?.parameters.firstNote);
  const firstNote=previous ? firstChoices[hash(seed)%firstChoices.length] : 'A';
  const secondChoices=notes.filter(n=>n!==firstNote && n!==previous?.parameters.secondNote);
  const secondNote=secondChoices[hash(seed+'next')%secondChoices.length];
  function pair(note:NoteName,key:string){const positions=positionsFor(note,sameNoteWorkout.generator.maxFret),offset=hash(seed+key)%positions.length;return [positions[offset],positions[(offset+1)%positions.length]];}
  return {id,userId,workoutId:sameNoteWorkout.id,version:1,seed,parameters:{firstNote,secondNote,firstPair:pair(firstNote,'first'),secondPair:pair(secondNote,'second')},exerciseIndex:0,exercises:sameNoteWorkout.exercises.map(()=>({selectedString:3,selections:[],exampleVisible:false,helpOpen:false})),elapsedMs:0,paused:false,bpm:80,subdivisions:true,startedAt:now,updatedAt:now,status:'in-progress',revision:0};
}
export function validateAttempt(a:WorkoutAttempt,userId:string){
  const fail=()=>{throw new Error('Saved workout cannot be resumed. Its data has been kept.');};
  if(!a || typeof a.id!=='string' || typeof a.seed!=='string' || !a.id || a.userId!==userId || a.workoutId!==sameNoteWorkout.id || a.version!==1 || !a.seed || !Number.isInteger(a.revision) || a.revision<0 || !Number.isInteger(a.exerciseIndex) || a.exerciseIndex<0 || a.exerciseIndex>4 || !Array.isArray(a.exercises) || a.exercises.length!==5 || !Number.isFinite(a.elapsedMs) || a.elapsedMs<0 || (a.subdivisions!==undefined && typeof a.subdivisions!=='boolean') || typeof a.paused!=='boolean' || !Number.isInteger(a.bpm) || a.bpm<40 || a.bpm>160 || a.bpm%5 || !Number.isFinite(Date.parse(a.startedAt)) || !Number.isFinite(Date.parse(a.updatedAt)) || Date.parse(a.updatedAt)<Date.parse(a.startedAt) || !['in-progress','completed'].includes(a.status))return fail();
  const p=a.parameters;if(!p || !eligibleNotes().includes(p.firstNote) || !eligibleNotes().includes(p.secondNote) || p.firstNote===p.secondNote)return fail();
  for(const [pair,note] of [[p.firstPair,p.firstNote],[p.secondPair,p.secondNote]] as const){if(!Array.isArray(pair) || pair.length!==2 || !pair.every(pos=>playablePosition(pos) && pitchAt(pos).name===note) || samePosition(pair[0],pair[1]))return fail();}
  if(a.exercises.some(e=>!e || (e.selectedString!==undefined && ![1,2,3,4].includes(e.selectedString)) || !Array.isArray(e.selections) || e.selections.length>2 || e.selections.some(p=>!playablePosition(p)) || (e.selections.length===2 && samePosition(e.selections[0],e.selections[1])) || typeof e.exampleVisible!=='boolean' || typeof e.helpOpen!=='boolean'))return fail();
  if(a.status==='completed' ? a.exerciseIndex!==4 || !a.paused || !a.completedAt || !Number.isFinite(Date.parse(a.completedAt)) || Date.parse(a.completedAt)<Date.parse(a.startedAt) : a.completedAt!==undefined)return fail();
}
export function reviseAttempt(a:WorkoutAttempt,patch:Partial<Pick<WorkoutAttempt,'exercises'|'elapsedMs'|'paused'|'bpm'|'subdivisions'>>,now:string):WorkoutAttempt {
  validateAttempt(a,a.userId);if(a.status!=='in-progress')throw new Error('Completed practice is immutable');
  const result={...a,...patch,updatedAt:now,revision:a.revision+1};validateAttempt(result,a.userId);if(result.elapsedMs<a.elapsedMs)throw new Error('Practice time cannot decrease');return result;
}
export function nextExercise(a:WorkoutAttempt,elapsedMs:number,now:string){
  const updated=reviseAttempt(a,{elapsedMs},now);
  // Progression is manual. Selections and sounds never gate physical practice.
  const result:WorkoutAttempt=a.exerciseIndex<4 ? {...updated,exerciseIndex:a.exerciseIndex+1} : {...updated,status:'completed',paused:true,completedAt:now};
  validateAttempt(result,a.userId);return result;
}
export function historyOf(attempts:readonly WorkoutAttempt[]):PracticeHistory[]{return attempts.filter(a=>a.status==='completed').map(a=>({attemptId:a.id,workoutId:a.workoutId,completedAt:a.completedAt!,elapsedMs:a.elapsedMs}));}
export function exerciseContent(a:WorkoutAttempt){
  const note=a.exerciseIndex<3 ? a.parameters.firstNote : a.parameters.secondNote;
  const pair=a.exerciseIndex<3 ? a.parameters.firstPair : a.parameters.secondPair;
  const titles=[`Find your first ${note}.`,`Find ${note} somewhere else.`,`Switch between two ${note}s.`,`Find ${note} in two places.`,`Keep ${note} in rhythm.`];
  const instructions=[`On your real banjo, find and play ${note} on any full-length string. Let it ring and listen.`, `Play ${note} in a different string/fret position. It may sound higher or lower and still share the same note name.`, `Alternate your two ${note} positions slowly. Keep your hands relaxed. Add the click if it helps.`, `Find and play ${note} in two different places on strings 1–4, between open and fret 7.`, `Alternate your two ${note} positions with a steady beat. Notice the string, fret and octave; the note name stays ${note}.`];
  return {note,pair,title:titles[a.exerciseIndex],instruction:instructions[a.exerciseIndex],examples:a.exerciseIndex===0 ? pair.slice(0,1) : pair,
    help:`Open G tuning gives each string a different starting pitch. Each fret raises it one semitone, so note names repeat across the neck. ${pair.map(p=>`String ${p.string}, fret ${p.fret}: ${pitchAt(p).label}`).join('; ')}. These share the name ${note}${pitchAt(pair[0]).midi===pitchAt(pair[1]).midi ? ' and the same pitch' : ', but have different octaves and pitches'}. The short fifth string starts at fret 5 and is not used in this workout.`};
}
export function formatPracticeTime(ms:number){const s=Math.floor(ms/1000);return `${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`;}
// A monotonic active clock. No wall-time catch-up after suspension or relaunch.
export class ActivePracticeClock {
  private since:number|null=null;
  private accumulated:number;
  constructor(accumulated:number){this.accumulated=accumulated;}
  resume(now:number){if(this.since===null)this.since=now;}
  read(now:number){return this.accumulated+(this.since===null ? 0 : Math.max(0,now-this.since));}
  pause(now:number){this.accumulated=this.read(now);this.since=null;return this.accumulated;}
}
