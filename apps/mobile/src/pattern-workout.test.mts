import { createRequire } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { patternLesson as lesson, previewLessons } from './pattern-lesson.ts';
import { startWorkout, advanceWorkout, validateWorkout, workoutResult } from './workout.ts';
import { selectPatternAnswer, checkPatternAnswer } from './pattern-workout.ts';
import { completedToday, curriculumSessions } from './goal-progress.ts';
import { ProgressStore, type ProgressStorage } from './progress-store.ts';
const now='2026-10-27T19:00:00.000Z';
const answer=(s:ReturnType<typeof startWorkout>,choice:number)=>checkPatternAnswer(selectPatternAnswer(s,lesson,choice),lesson);
function finishLearn(s:ReturnType<typeof startWorkout>){const example=advanceWorkout(s,lesson,now);assert.equal(example.phase,'learn');assert.equal(example.pattern?.learnPage,'example');assert.throws(()=>answer(example,1));return advanceWorkout(example,lesson,now);}
function complete(){let s=startWorkout('A',lesson,'stable');s=finishLearn(s);s=answer(s,1);s=advanceWorkout(s,lesson,now);s=answer(s,1);return advanceWorkout(s,lesson,now);}
test('pattern flow requires application, retains mistakes, and resumes without changing first-attempt evidence',()=>{
  let s=startWorkout('A',lesson,'stable');assert.throws(()=>workoutResult(s,lesson));
  s=finishLearn(s);assert.throws(()=>advanceWorkout(s,lesson,now));
  s=answer(s,0);assert.throws(()=>advanceWorkout(s,lesson,now));assert.throws(()=>checkPatternAnswer(s,lesson));
  s=JSON.parse(JSON.stringify(s));validateWorkout(s,'A',lesson);
  s=answer(s,1);assert.throws(()=>selectPatternAnswer(s,lesson,0));s=advanceWorkout(s,lesson,now);
  assert.throws(()=>advanceWorkout(s,lesson,now));s=answer(s,1);s=advanceWorkout(s,lesson,now);
  assert.deepEqual(workoutResult(s,lesson),{id:'stable',userId:'A',lessonId:lesson.id,contentVersion:1,completedAt:now,correct:1,total:2});
  assert.deepEqual(workoutResult(JSON.parse(JSON.stringify(s)),lesson),workoutResult(s,lesson));assert.throws(()=>advanceWorkout(s,lesson,now));
});
test('pattern refuses forged phases, account/version mismatch, invalid choices and timestamps',()=>{
  const s=startWorkout('A',lesson,'s');assert.throws(()=>validateWorkout(s,'B',lesson));assert.throws(()=>validateWorkout(s,'A',{...lesson,version:2}));
  assert.throws(()=>validateWorkout({...s,phase:'summary',completedAt:now},'A',lesson));assert.throws(()=>validateWorkout({...s,pattern:undefined},'A',lesson));
  let p=finishLearn(s);assert.throws(()=>selectPatternAnswer(p,lesson,999));p=advanceWorkout(answer(p,1),lesson,now);p=answer(p,1);assert.throws(()=>advanceWorkout(p,lesson,'bad-date'));
});
test('placeholder is absent from release catalog and does not count as validated history',()=>{
  assert.equal(previewLessons(false).length,0);assert.equal(previewLessons(true)[0].validation,'placeholder');
  const r=workoutResult(complete(),lesson);assert.equal(curriculumSessions([r,{...r,id:'test',lessonId:'__development_sync_check__'}]).length,0);
  assert.equal(completedToday([r],lesson.id,1,new Date(now)),true);
  assert.equal(completedToday([r],lesson.id,1,new Date('2026-10-28T19:00:00Z')),false);
  assert.equal(completedToday([r],lesson.id,2,new Date(now)),false);
});
test('new pattern workout survives local restart, offline completion and recovery on a second device',async()=>{
  const values=new Map<string,string>(),rows=new Map();let offline=true;
  const disk:ProgressStorage={async getItem(k){return values.get(k)??null;},async setItem(k,v){values.set(k,v);}};
  const remote={async save(s:any){if(offline)throw Error('offline');rows.set(s.id,s);},async list(){if(offline)throw Error('offline');return [...rows.values()];}};
  const a=new ProgressStore('A',disk,remote);let s=finishLearn(startWorkout('A',lesson,'stable'));s=answer(s,0);await a.saveWorkout(s);
  const b=new ProgressStore('A',disk,remote);assert.deepEqual((await b.load()).workout,s);
  s=answer(s,1);s=advanceWorkout(s,lesson,now);s=answer(s,1);s=advanceWorkout(s,lesson,now);const result=workoutResult(s,lesson);
  await b.complete(result);await assert.rejects(b.sync());assert.equal((await b.load()).workout,undefined);assert.deepEqual((await b.load()).pending,['stable']);
  offline=false;await b.sync();const secondDisk:ProgressStorage={async getItem(){return null;},async setItem(){}};
  const second=new ProgressStore('A',secondDisk,remote);assert.deepEqual((await second.sync()).sessions,[result]);
});

test('placeholder transforms refer to existing primitives with consistent played frets and silent fifth',()=>{
  const content=createRequire(import.meta.url)('./content/starter-v1.json');
  for(const q of [lesson.guided,lesson.independent]){
    const source=content.voicings.find((v:any)=>v.id===q.sourceVoicing);
    const target=content.voicings.find((v:any)=>v.id===q.targetVoicing);
    assert.ok(source && target);assert.equal(source.frets[0],null);assert.equal(target.frets[0],null);
    assert.deepEqual(target.frets.slice(1),source.frets.slice(1).map((n:number)=>n+q.shift));
    assert.equal(q.choices[q.answerIndex],q.sourceFret+q.shift);
  }
  // This consistency check does not grant instructional content approval.
});

test('older pattern saves remain resumable without the optional concept-page field',()=>{let s=finishLearn(startWorkout('A',lesson,'legacy'));delete s.pattern!.learnPage;validateWorkout(s,'A',lesson);s=answer(s,1);assert.equal(advanceWorkout(s,lesson,now).phase,'quiz');});
