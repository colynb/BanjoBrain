export type Exercise = {
  id: string;
  prompt: string;
  choices: readonly string[];
  answerIndex: number;
  explanation: string;
};
export type ApprovedLesson = {
  id: string;
  version: number;
  title: string;
  approval: { reviewer: string; approvedAt: string };
  exercises: readonly Exercise[];
};
// Intentionally empty until independent music review and explicit content approval.
export const lessons: readonly ApprovedLesson[] = [];
