import content from './content/starter-v1.json';
export type Exercise = { id: string; prompt: string; choices: readonly string[]; answerIndex: number; explanation: string };
export type Voicing = { id: string; name: string; root: string; frets: readonly (number | null)[]; notes: readonly string[]; fingering: string };
export type ApprovedLesson = {
  id: string; version: number; title: string; objective: string;
  approval: { reviewer: string; approvedAt: string };
  teaching: readonly string[]; practice: string; voicings: readonly string[]; exercises: readonly Exercise[];
};
if (content.status !== 'approved-for-integration' || !content.approval.reviewer) throw new Error('Lesson approval is required');
export const lessons: readonly ApprovedLesson[] = content.lessons.map(lesson => ({ ...lesson, approval: content.approval }));
export const voicings: readonly Voicing[] = content.voicings;
