import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startWorkout, answerWorkout, advanceWorkout, validateWorkout, workoutResult } from './workout.ts';
import type { ApprovedLesson } from './lessons';
const require=createRequire(import.meta.url);
const content: { lessons: Omit<ApprovedLesson,'approval'>[]; approval: ApprovedLesson['approval'] }=require('./content/starter-v1.json');
const lessons=content.lessons.map(lesson => ({...lesson, approval:content.approval}));
const now='2026-10-26T20:00:00.000Z';
for (const lesson of lessons) {
  test(`${lesson.id}: complete actual approved quiz with stable ID and score`, () => {
    let state=startWorkout('user_A',lesson,'stable-session');
    assert.throws(() => workoutResult(state,lesson),/not complete/);
    state=advanceWorkout(advanceWorkout(state,lesson,now),lesson,now);
    for (const question of lesson.exercises) {
      assert.throws(() => advanceWorkout(state,lesson,now),/Answer before/);
      state=answerWorkout(state,lesson,question.answerIndex);
      assert.throws(() => answerWorkout(state,lesson,0),/cannot be changed/);
      state=advanceWorkout(state,lesson,now);
    }
    const result=workoutResult(state,lesson);
    assert.equal(result.correct,lesson.exercises.length);
    assert.equal(result.id,'stable-session');
    assert.deepEqual(result,workoutResult(JSON.parse(JSON.stringify(state)),lesson));
  });
}
test('wrong answers are retained and scored honestly', () => {
  const lesson=lessons[0]; let state=startWorkout('user_A',lesson,'session');
  state=advanceWorkout(advanceWorkout(state,lesson,now),lesson,now);
  for (const [index,question] of lesson.exercises.entries()) {
    state=answerWorkout(state,lesson,index===0 ? (question.answerIndex+1)%question.choices.length : question.answerIndex);
    state=advanceWorkout(state,lesson,now);
  }
  assert.equal(workoutResult(state,lesson).correct,2);
});
test('saved quiz refuses another account, changed content and invalid choice', () => {
  const lesson=lessons[0]; let state=startWorkout('user_A',lesson,'session');
  assert.throws(() => validateWorkout(state,'user_B',lesson));
  assert.throws(() => validateWorkout(state,'user_A',{...lesson,version:2}));
  state=advanceWorkout(advanceWorkout(state,lesson,now),lesson,now);
  assert.throws(() => answerWorkout(state,lesson,999));
  assert.throws(() => validateWorkout({...state,answers:[-1]},'user_A',lesson));
});
