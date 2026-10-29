import type { Workout } from './workout';
import type { PatternLesson } from './pattern-lesson';
import type { CompletedSession } from './progress';
export type PatternState={learnPage?:'concept'|'example';selection:number|null;checked:boolean;guidedAttempts:number[];checkAttempts:number[]};
export function initialPattern():PatternState{return {learnPage:'concept',selection:null,checked:false,guidedAttempts:[],checkAttempts:[]};}
export function validatePattern(state:Workout,userId:string,lesson:PatternLesson){
  const p=state?.pattern;
  const invalid=()=>{throw new Error('This saved pattern session cannot be resumed with the current lesson.');};
  if(!state || !p || !state.sessionId || state.userId!==userId || state.lessonId!==lesson.id || state.version!==lesson.version || !['learn','practice','quiz','summary'].includes(state.phase) || state.questionIndex!==0 || !Array.isArray(state.answers) || state.answers.length || !Array.isArray(p.guidedAttempts) || !Array.isArray(p.checkAttempts) || typeof p.checked!=='boolean')return invalid();
  if(p.learnPage!==undefined && !['concept','example'].includes(p.learnPage))return invalid();
  if(state.phase!=='learn' && p.learnPage==='concept')return invalid();
  const validChoice=(choice:number,length:number)=>Number.isInteger(choice) && choice>=0 && choice<length;
  if(p.guidedAttempts.some(choice=>!validChoice(choice,lesson.guided.choices.length)) || p.checkAttempts.some(choice=>!validChoice(choice,lesson.independent.choices.length)))return invalid();
  for(const [answers,q] of [[p.guidedAttempts,lesson.guided],[p.checkAttempts,lesson.independent]] as const){
    const firstCorrect=answers.indexOf(q.answerIndex);
    if(firstCorrect!==-1 && firstCorrect!==answers.length-1)return invalid();
  }
  const question=state.phase==='practice' ? lesson.guided : lesson.independent;
  if(p.selection!==null && !validChoice(p.selection,question.choices.length))return invalid();
  const attempts=state.phase==='practice' ? p.guidedAttempts : p.checkAttempts;
  if(['practice','quiz'].includes(state.phase) && attempts.at(-1)===question.answerIndex && !p.checked)return invalid();
  if(p.checked && (p.selection===null || attempts.at(-1)!==p.selection))return invalid();
  if(state.phase==='learn' && (p.guidedAttempts.length || p.checkAttempts.length || p.selection!==null || p.checked))return invalid();
  if(state.phase==='practice' && p.checkAttempts.length)return invalid();
  if(['quiz','summary'].includes(state.phase) && p.guidedAttempts.at(-1)!==lesson.guided.answerIndex)return invalid();
  if(state.phase==='summary' && (p.checkAttempts.at(-1)!==lesson.independent.answerIndex || p.selection!==null || p.checked || !state.completedAt || !Number.isFinite(Date.parse(state.completedAt))))return invalid();
  if(state.phase!=='summary' && state.completedAt!==undefined)return invalid();
}
export function selectPatternAnswer(state:Workout,lesson:PatternLesson,choice:number):Workout{
  validatePattern(state,state.userId,lesson);
  const p=state.pattern!,q=state.phase==='practice' ? lesson.guided : lesson.independent;
  if(!['practice','quiz'].includes(state.phase) || !Number.isInteger(choice) || choice<0 || choice>=q.choices.length || (p.checked && p.selection===q.answerIndex))throw new Error('Answer cannot be selected now');
  return {...state,pattern:{...p,selection:choice,checked:false}};
}
export function checkPatternAnswer(state:Workout,lesson:PatternLesson):Workout{
  validatePattern(state,state.userId,lesson);const p=state.pattern!;
  if(!['practice','quiz'].includes(state.phase) || p.selection===null || p.checked)throw new Error('Choose an answer before checking');
  const key=state.phase==='practice' ? 'guidedAttempts' : 'checkAttempts';
  return {...state,pattern:{...p,checked:true,[key]:[...p[key],p.selection]}};
}
export function advancePattern(state:Workout,lesson:PatternLesson,now:string):Workout{
  validatePattern(state,state.userId,lesson);const p=state.pattern!;
  if(state.phase==='learn' && p.learnPage==='concept')return {...state,pattern:{...p,learnPage:'example'}};
  if(state.phase==='summary')throw new Error('Session is already complete');
  if(state.phase!=='learn'){
    const q=state.phase==='practice' ? lesson.guided : lesson.independent;
    if(!p.checked || p.selection!==q.answerIndex)throw new Error('Apply the rule correctly before continuing');
  }
  const phase=state.phase==='learn' ? 'practice' : state.phase==='practice' ? 'quiz' : 'summary';
  if(phase==='summary' && !Number.isFinite(Date.parse(now)))throw new Error('Invalid completion time');
  return {...state,phase,pattern:{...p,selection:null,checked:false},...(phase==='summary' ? {completedAt:now} : {})};
}
export function patternResult(state:Workout,lesson:PatternLesson):CompletedSession{
  validatePattern(state,state.userId,lesson);
  if(state.phase!=='summary' || !state.completedAt)throw new Error('Pattern session is not complete');
  const p=state.pattern!;
  // Score records FIRST attempts on two in-app application checks, never playing accuracy.
  return {id:state.sessionId,userId:state.userId,lessonId:lesson.id,contentVersion:lesson.version,completedAt:state.completedAt,total:2,correct:Number(p.guidedAttempts[0]===lesson.guided.answerIndex)+Number(p.checkAttempts[0]===lesson.independent.answerIndex)};
}
