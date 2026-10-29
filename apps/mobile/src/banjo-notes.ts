import { pitchAt, type BanjoString } from './pitch-model.ts';
import type { Voicing } from './lessons';
export function noteForString(voicing: Voicing, string: number): string | null {
  if (!Number.isInteger(string) || string < 1 || string > 5) throw new Error('Invalid string');
  if (voicing.frets[5-string] === null) return null;
  if (string === 5) throw new Error('Fifth-string audio is outside this approved workout');
  return pitchAt({string:string as BanjoString,fret:voicing.frets[5-string]!}).label;
}
export function chordNotes(voicing: Voicing): readonly string[] {
  return [4,3,2,1].map(string => {
    const note=noteForString(voicing,string);
    if (!note) throw new Error('Incomplete voicing');
    return note;
  });
}
