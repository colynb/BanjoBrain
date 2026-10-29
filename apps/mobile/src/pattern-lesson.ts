import type { ApprovedLesson } from './lessons';
export type PatternQuestion={prompt:string;sourceVoicing:string;sourceFret:number;shift:number;choices:readonly number[];answerIndex:number;targetVoicing:string;hint:string;explanation:string};
export type PatternLesson={
  kind:'pattern';validation:'placeholder';id:string;version:number;title:string;objective:string;benefit:string;capability:string;
  rule:string;example:string;guided:PatternQuestion;independent:PatternQuestion;
};
// New instructional copy/checks are a development fixture, NOT approved curriculum.
// Diagram IDs refer to the separately checked existing four-long-string primitives.
export const patternLesson:PatternLesson={
  kind:'pattern',validation:'placeholder',id:'__preview_pattern_move_major__',version:1,
  title:'Move a major chord to a new root',objective:'Apply one movement rule in two directions.',
  benefit:'Understand the relationship, then use it somewhere else on the neck.',
  capability:'You applied the same movement to every played note in this example.',
  rule:'Move every played note by the same number of frets. The relationships stay the same, so the chord keeps its quality.',
  example:'This example uses four long strings. The root is on string 3; the other played notes supply the third and fifth. Keep the short fifth string silent.',
  guided:{prompt:'The root moves up two frets. Where should you move the whole pattern?',sourceVoicing:'c-barre-5',sourceFret:5,shift:2,choices:[3,7,9],answerIndex:1,targetVoicing:'d-barre-7',hint:'Add the root’s two-fret movement to fret 5. Move every played string together.',explanation:'5 + 2 = 7. Every played note moves two frets, preserving the major-chord relationship.'},
  independent:{prompt:'Now start at fret 7. The root moves down two frets. Where does the whole pattern go?',sourceVoicing:'d-barre-7',sourceFret:7,shift:-2,choices:[3,5,7],answerIndex:1,targetVoicing:'c-barre-5',hint:'Apply the same movement to every played note.',explanation:'7 − 2 = 5. Lowering every played note by the same amount preserves the relationship.'},
};
export function isPatternLesson(lesson:ApprovedLesson|PatternLesson):lesson is PatternLesson{return 'kind' in lesson && lesson.kind==='pattern';}
export function previewLessons(enabled:boolean):readonly PatternLesson[]{return enabled ? [patternLesson] : [];}
export function isPlaceholderId(id:string){return id.startsWith('__preview_');}
