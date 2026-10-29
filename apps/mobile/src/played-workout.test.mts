import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pitchAt,positionsFor,tuning,fretWireFraction,noteNames,type BanjoString} from './pitch-model.ts';
import {ActivePracticeClock,createAttempt,eligibleNotes,exerciseContent,formatPracticeTime,historyOf,nextExercise,reviseAttempt,sameNoteWorkout,validateAttempt} from './played-workout.ts';
import {PlayedStore} from './played-store.ts';
const now='2026-10-28T17:00:00.000Z';
const fresh=(id='one',seed='seed')=>createAttempt('A',id,seed,now);
const memory=()=>{const data=new Map<string,string>();return {async getItem(k:string){return data.get(k)??null;},async setItem(k:string,v:string){data.set(k,v);}};};
test('open G pitches, octave equivalence and physical fifth-string start',()=>{
 assert.deepEqual([5,4,3,2,1].map(string=>pitchAt({string:string as BanjoString,fret:tuning[string as BanjoString].startFret}).label),['G4','D3','G3','B3','D4']);
 assert.deepEqual(positionsFor('A').map(p=>[p.string,p.fret,pitchAt(p).label]),[[1,7,'A4'],[3,2,'A3'],[4,7,'A3']]);
 assert.equal(pitchAt({string:2,fret:7}).label,'F#4');assert.equal(pitchAt({string:5,fret:7}).label,'A4');
 assert.throws(()=>pitchAt({string:5,fret:0}));assert.throws(()=>pitchAt({string:3,fret:-1}));assert.throws(()=>pitchAt({string:1,fret:1.5}));
 for(const string of [1,2,3,4] as const)for(let fret=1;fret<=7;fret++)assert.equal(pitchAt({string,fret}).midi,pitchAt({string,fret:fret-1}).midi+1);
});
test('every discoverable position has an octave-correct pinned sample',()=>{
 const manifest=createRequire(import.meta.url)('../assets/audio/banjo/manifest.json');
 for(const string of [1,2,3,4] as const)for(let fret=0;fret<=7;fret++)assert.ok(manifest.samples.some((s:{note:string})=>s.note===pitchAt({string,fret}).label));
 for(const name of noteNames)for(const p of positionsFor(name))assert.ok(p.string!==5 && p.fret>=0 && p.fret<=7);
});
test('five intentional played exercises advance without any answer or selection',()=>{
 assert.deepEqual(sameNoteWorkout.exercises.map(e=>e.kind),['find','find-another','alternate','transfer','rhythm']);
 let a=fresh();assert.equal(a.parameters.firstNote,'A');const prompts=[];
 for(let i=0;i<5;i++){assert.equal(a.exerciseIndex,i);prompts.push(exerciseContent(a));a=nextExercise(a,1000*(i+1),now);}
 assert.equal(a.status,'completed');assert.equal(a.elapsedMs,5000);assert.equal(a.exercises.every(e=>e.selections.length===0),true);
 assert.ok(prompts.slice(0,3).every(p=>p.note==='A'));assert.equal(prompts[3].note,prompts[4].note);
 assert.throws(()=>nextExercise(a,6000,now));assert.equal(historyOf([a])[0].elapsedMs,5000);
});
test('generation is deterministic, repeat varies the note, and all examples remain reachable',()=>{
 let previous=fresh();for(let i=0;i<5;i++)previous=nextExercise(previous,1000,now);
 for(let i=0;i<500;i++){
   const a=createAttempt('A',`repeat${i}`,`seed${i}`,now,previous),b=createAttempt('A',`repeat${i}`,`seed${i}`,now,previous);
   assert.deepEqual(a,b);assert.notEqual(a.parameters.firstNote,previous.parameters.firstNote);assert.notEqual(a.parameters.secondNote,previous.parameters.secondNote);assert.equal(a.elapsedMs,0);assert.equal(a.exerciseIndex,0);assert.notEqual(a.id,previous.id);
   for(const n of eligibleNotes())assert.ok(positionsFor(n).length>=2);
   for(const pair of [a.parameters.firstPair,a.parameters.secondPair]){assert.notDeepEqual(pair[0],pair[1]);assert.equal(pitchAt(pair[0]).name,pitchAt(pair[1]).name);assert.ok(pair.every(p=>p.string!==5 && p.fret<=7));}
 }
});
test('active clock excludes paused, background, navigation and cold-start wall time; no five-minute cutoff',()=>{
 const c=new ActivePracticeClock(0);c.resume(100);assert.equal(c.read(1100),1000);c.pause(2100);assert.equal(c.read(100000),2000);
 c.resume(100000);c.resume(100100);assert.equal(c.pause(102000),4000);
 const restored=new ActivePracticeClock(4000);assert.equal(restored.read(999999),4000);restored.resume(999999);assert.equal(restored.read(1309999),314000);assert.equal(formatPracticeTime(314000),'05:14');
 let a=fresh();a=reviseAttempt(a,{elapsedMs:314000},now);assert.equal(a.status,'in-progress');assert.equal(a.exerciseIndex,0);
});
test('exercise 3, timer, paused state, tempo, selections and help survive save/resume',async()=>{
 const disk=memory(),store=new PlayedStore('A',disk);let a=fresh();await store.save(a);a=nextExercise(a,1200,now);await store.save(a);a=nextExercise(a,2500,now);await store.save(a);
 a=reviseAttempt(a,{elapsedMs:12345,paused:true,bpm:95,subdivisions:false,exercises:a.exercises.map((e,i)=>i===2 ? {...e,selectedString:3,selections:[{string:3,fret:2}],exampleVisible:true,helpOpen:true} : e)},now);await store.save(a);
 const saved=(await new PlayedStore('A',disk).load()).attempts.one;assert.deepEqual(saved,a);assert.equal(saved.exerciseIndex,2);assert.deepEqual((await new PlayedStore('B',disk).load()).attempts,{});
 assert.throws(()=>validateAttempt(a,'B'));assert.throws(()=>validateAttempt({...a,version:2},'A'));
});
test('independent attempts coexist, completed history is immutable, and deletion blocks late writes',async()=>{
 const disk=memory(),store=new PlayedStore('A',disk);let a=fresh();await store.save(a);const b=fresh('two','other');await store.save(b);
 for(let i=0;i<5;i++){a=nextExercise(a,1000,now);await store.save(a);}await store.save(a);
 assert.equal(Object.keys((await store.load()).attempts).length,2);await assert.rejects(store.save({...a,elapsedMs:2000}),/immutable/);
 await assert.rejects(store.save(b),/Stale/);await store.eraseForDeletion();assert.deepEqual(await store.load(),{attempts:{},deleting:true});await assert.rejects(store.save(fresh('late')),/deletion pending/);
});
test('corrupt storage and failed writes are surfaced without fabricating completion',async()=>{
 const bad=new PlayedStore('A',{async getItem(){return '{broken';},async setItem(){throw Error('must not overwrite');}});await assert.rejects(bad.save(fresh()));
 const full=new PlayedStore('A',{async getItem(){return null;},async setItem(){throw Error('disk full');}});await assert.rejects(full.save(fresh()),/disk full/);
 const a=fresh();assert.throws(()=>validateAttempt({...a,exerciseIndex:5},'A'));assert.throws(()=>validateAttempt({...a,elapsedMs:-1},'A'));assert.throws(()=>validateAttempt({...a,parameters:{...a.parameters,firstPair:[{string:5,fret:5},{string:3,fret:2}]}},'A'));
});

test('fret geometry increases with diminishing spaces and the fifth string starts at wire 5',()=>{assert.equal(fretWireFraction(0),0);assert.equal(fretWireFraction(7),1);let prior=1;for(let f=1;f<=7;f++){const space=fretWireFraction(f)-fretWireFraction(f-1);assert.ok(space>0 && space<prior);prior=space;}assert.ok(fretWireFraction(5)<1);});

test('deletion clears only this account and rejects late data after a restart',async()=>{const disk=memory();const a=new PlayedStore('A',disk),b=new PlayedStore('B',disk);await a.save(fresh());await b.save(createAttempt('B','other','seed',now));await a.eraseForDeletion();assert.equal(Object.keys((await b.load()).attempts).length,1);await assert.rejects(new PlayedStore('A',disk).save(fresh('late')),/deletion pending/);});

test('resume reads wait for a pending exit checkpoint from another controller',async()=>{const disk=memory(),first=new PlayedStore('A',disk),second=new PlayedStore('A',disk);let a=fresh();await first.save(a);a=reviseAttempt(a,{elapsedMs:5999},now);const pending=first.save(a);const resumed=await second.load();await pending;assert.equal(resumed.attempts.one.elapsedMs,5999);assert.equal(resumed.attempts.one.revision,1);});
