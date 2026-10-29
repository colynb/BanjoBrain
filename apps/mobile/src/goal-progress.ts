import type { CompletedSession } from './progress';
import { isPlaceholderId } from './pattern-lesson.ts';
export function localDay(date:Date){return `${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()}`;}
export function completedToday(sessions:readonly CompletedSession[],id:string,version:number,now:Date){return sessions.some(s=>s.lessonId===id && s.contentVersion===version && localDay(new Date(s.completedAt))===localDay(now));}
export function curriculumSessions(sessions:readonly CompletedSession[]){return sessions.filter(s=>!isPlaceholderId(s.lessonId) && s.lessonId!=='__development_sync_check__');}
