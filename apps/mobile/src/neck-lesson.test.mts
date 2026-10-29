import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {AttemptStore} from './attempt-store.ts';
import {advanceNeck,chromaticSequence,createNeckAttempt,editNeckAttempt,neckNamespace,neckParts,noteDisplay,noteLocations,rangePositions,validateNeckAttempt,type NeckAttempt} from './neck-lesson.ts';
import {pitchAt} from './pitch-model.ts';
const now='2026-10-28T20:00:00.000Z';
const memory=()=>{const values=new Map<string,string>();return {async getItem(k:string){return values.get(k)??null;},async setItem(k:string,v:string){values.set(k,v);}};};
test('each part steps chromatically from A through G sharp with all common sharp/flat aliases',()=>{
 assert.deepEqual(chromaticSequence,['A','A#','B','C','C#','D','D#','E','F','F#','G','G#']);
 assert.deepEqual(neckParts.map(p=>[p.min,p.max]),[[0,7],[8,12]]);
 assert.deepEqual(chromaticSequence.filter(n=>n.includes('#')).map(n=>noteDisplay[n]),['A♯ / B♭','C♯ / D♭','D♯ / E♭','F♯ / G♭','G♯ / A♭']);
 for(const part of [0,1] as const){let a=createNeckAttempt('A',`part${part}`,part,now);for(let i=0;i<12;i++){assert.equal(a.exerciseIndex,i);assert.equal(a.status,'in-progress');a=advanceNeck(a,1000*(i+1),now);}assert.equal(a.status,'completed');assert.equal(a.exercises.every(e=>e.selections.length===0),true);validateNeckAttempt(a,'A');assert.throws(()=>advanceNeck(a,13000,now));}
});
test('lower neck handles notes missing from some strings and the short fifth string correctly',()=>{
 assert.deepEqual(noteLocations(0,'A'),[{string:1,fret:7},{string:3,fret:2},{string:4,fret:7},{string:5,fret:7}]);
 assert.deepEqual(noteLocations(0,'A#'),[{string:3,fret:3}]);
 assert.equal(noteLocations(0,'A').some(p=>p.string===2),false);
 assert.deepEqual(rangePositions(0).filter(p=>p.string===5).map(p=>[p.fret,pitchAt(p).label]),[[5,'G4'],[6,'G#4'],[7,'A4']]);
});
test('upper neck uses frets 8 through 12 on every string, including the fifth',()=>{
 assert.equal(rangePositions(1).length,25);assert.ok(rangePositions(1).every(p=>p.fret>=8 && p.fret<=12));
 assert.deepEqual(noteLocations(1,'A'),[{string:2,fret:10}]);
 assert.deepEqual(noteLocations(1,'D'),[{string:1,fret:12},{string:4,fret:12},{string:5,fret:12}]);
 assert.equal(pitchAt({string:5,fret:12}).label,'D5');
 for(const part of [0,1] as const)for(const note of chromaticSequence){const matches=noteLocations(part,note);assert.ok(matches.length>0);assert.ok(matches.every(p=>pitchAt(p).name===note));}
});
test('all reference positions have an octave-accurate bundled sample',()=>{
 const manifest=createRequire(import.meta.url)('../assets/audio/banjo/manifest.json');
 for(const part of [0,1] as const)for(const p of rangePositions(part))assert.ok(manifest.samples.some((s:{note:string})=>s.note===pitchAt(p).label),pitchAt(p).label);
});
test('new lesson state resumes its note, tapped hint and revealed positions; previous note is allowed',async()=>{
 const disk=memory(),store=new AttemptStore<NeckAttempt>('A',disk,validateNeckAttempt,neckNamespace,true);let a=createNeckAttempt('A','one',0,now);await store.save(a);
 a=advanceNeck(a,1000,now);await store.save(a);a=editNeckAttempt(a,{exercises:a.exercises.map((e,i)=>i===1 ? {...e,reveal:true,selections:[{string:3,fret:3}]} : e)},now);await store.save(a);
 const saved=(await new AttemptStore<NeckAttempt>('A',disk,validateNeckAttempt,neckNamespace,true).load()).attempts.one;assert.deepEqual(saved,a);
 a=editNeckAttempt(a,{exerciseIndex:0},now);await store.save(a);assert.equal((await store.load()).attempts.one.exerciseIndex,0);
 assert.equal(a.exercises[1].reveal,true);
});
test('parts have independent attempts; repeating preserves history; deletion is account isolated',async()=>{
 const disk=memory(),store=new AttemptStore<NeckAttempt>('A',disk,validateNeckAttempt,neckNamespace,true);let a=createNeckAttempt('A','part1',0,now);await store.save(a);const b=createNeckAttempt('A','part2',1,now);await store.save(b);
 for(let i=0;i<12;i++){a=advanceNeck(a,i*1000,now);await store.save(a);}await store.save(a);
 await assert.rejects(store.save({...a,elapsedMs:999999}),/immutable/);
 await store.save(createNeckAttempt('A','repeat',0,now));assert.equal(Object.keys((await store.load()).attempts).length,3);
 assert.equal((await store.load()).attempts.part2.exerciseIndex,0);
 const other=new AttemptStore<NeckAttempt>('B',disk,validateNeckAttempt,neckNamespace,true);await other.save(createNeckAttempt('B','other',1,now));await store.eraseForDeletion();assert.equal(Object.keys((await other.load()).attempts).length,1);await assert.rejects(store.save(createNeckAttempt('A','late',0,now)),/deletion pending/);
});
test('invalid part, note index, lower fifth-string location and owner are rejected',()=>{
 const a=createNeckAttempt('A','one',0,now);assert.throws(()=>validateNeckAttempt(a,'B'));assert.throws(()=>validateNeckAttempt({...a,exerciseIndex:12},'A'));assert.throws(()=>createNeckAttempt('A','bad',2 as 0,now));
 assert.throws(()=>editNeckAttempt(a,{exercises:a.exercises.map(e=>({...e,selections:[{string:5,fret:2}]}))},now));
});
