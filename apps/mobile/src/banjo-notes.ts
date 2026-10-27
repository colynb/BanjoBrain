import type { Voicing } from './lessons';
export function noteForString(voicing: Voicing, string: number): string | null {
  if (!Number.isInteger(string) || string < 1 || string > 5) throw new Error('Invalid string');
  if (voicing.frets[5-string] === null) return null;
  if (string === 5) throw new Error('Fifth-string audio is outside this approved workout');
  return voicing.notes[4-string];
}
export function chordNotes(voicing: Voicing): readonly string[] {
  return [4,3,2,1].map(string => {
    const note=noteForString(voicing,string);
    if (!note) throw new Error('Incomplete voicing');
    return note;
  });
}
