import { isPatternLesson, type PatternLesson } from './pattern-lesson.ts';
import { advancePattern, initialPattern, patternResult, validatePattern, type PatternState } from './pattern-workout.ts';
import type { ApprovedLesson } from './lessons';
import type { CompletedSession } from './progress';
export type SessionLesson=ApprovedLesson|PatternLesson;
export type Workout = {
  pattern?: PatternState;
  sessionId: string; userId: string; lessonId: string; version: number;
  phase: 'learn' | 'practice' | 'quiz' | 'summary'; questionIndex: number; answers: number[]; completedAt?: string;
};
export function validateWorkout(state: Workout, userId: string, lesson: SessionLesson) {
  if(isPatternLesson(lesson)){validatePattern(state,userId,lesson);return;}
  if (!state || !state.sessionId || state.userId !== userId || state.lessonId !== lesson.id || state.version !== lesson.version ||
    !['learn','practice','quiz','summary'].includes(state.phase) || !Array.isArray(state.answers) ||
    !Number.isInteger(state.questionIndex) || state.questionIndex < 0 || state.questionIndex >= lesson.exercises.length ||
    state.answers.some((answer, index) => !Number.isInteger(answer) || !lesson.exercises[index] || answer < 0 || answer >= lesson.exercises[index].choices.length) ||
    (['learn','practice'].includes(state.phase) && (state.answers.length !== 0 || state.questionIndex !== 0)) ||
    (state.phase === 'quiz' && ![state.questionIndex,state.questionIndex+1].includes(state.answers.length)) ||
    (state.phase === 'summary' && (state.questionIndex !== lesson.exercises.length-1 || state.answers.length !== lesson.exercises.length || !state.completedAt || !Number.isFinite(Date.parse(state.completedAt))))) {
    throw new Error('This saved workout cannot be resumed with the current lesson.');
  }
}
export function startWorkout(userId: string, lesson: SessionLesson, sessionId: string): Workout {
  return { sessionId, userId, lessonId: lesson.id, version: lesson.version, phase: 'learn', questionIndex: 0, answers: [], ...(isPatternLesson(lesson) ? {pattern:initialPattern()} : {}) };
}
export function answerWorkout(state: Workout, lesson: SessionLesson, choice: number): Workout {
  validateWorkout(state, state.userId, lesson);
  if(isPatternLesson(lesson))throw new Error('Use the pattern application check');
  if (state.phase !== 'quiz' || state.answers.length !== state.questionIndex || !Number.isInteger(choice) || choice < 0 || choice >= lesson.exercises[state.questionIndex].choices.length) throw new Error('Answer cannot be changed or skipped');
  return { ...state, answers: [...state.answers, choice] };
}
export function advanceWorkout(state: Workout, lesson: SessionLesson, now: string): Workout {
  validateWorkout(state, state.userId, lesson);
  if(isPatternLesson(lesson))return advancePattern(state,lesson,now);
  if (state.phase === 'learn') return { ...state, phase: 'practice' };
  if (state.phase === 'practice') return { ...state, phase: 'quiz' };
  if (state.phase !== 'quiz' || state.answers.length !== state.questionIndex+1) throw new Error('Answer before continuing');
  if (state.questionIndex < lesson.exercises.length-1) return { ...state, questionIndex: state.questionIndex+1 };
  if (!Number.isFinite(Date.parse(now))) throw new Error('Invalid completion time');
  return { ...state, phase: 'summary', completedAt: now };
}
export function workoutResult(state: Workout, lesson: SessionLesson): CompletedSession {
  validateWorkout(state, state.userId, lesson);
  if(isPatternLesson(lesson))return patternResult(state,lesson);
  if (state.phase !== 'summary' || !state.completedAt) throw new Error('Workout is not complete');
  return { id: state.sessionId, userId: state.userId, lessonId: lesson.id, contentVersion: lesson.version, completedAt: state.completedAt,
    correct: state.answers.filter((answer,index) => answer===lesson.exercises[index].answerIndex).length, total: lesson.exercises.length };
}
