// Scale types for the scale explorer: each one is a pick from the 12 notes, written against the major scale.
// Pure logic so the spellings can be tested. Descriptions are draft content pending musical review.
import { NAMES, PC, flat, majorScaleOf, scaleOnString, sharp, spellIn } from './music.ts';

export type ScaleType = { id: string; name: string; offs: number[]; about: string };
// offs: frets above the root. Labels come from comparing each note with the major scale's note of the same number.
export const SCALE_TYPES: ScaleType[] = [
  { id: 'major', name: 'Major', offs: [0, 2, 4, 5, 7, 9, 11], about: 'The do-re-mi scale: bright and settled. Most bluegrass is in major keys.' },
  { id: 'minor', name: 'Minor', offs: [0, 2, 3, 5, 7, 8, 10], about: 'Major with the 3, 6 and 7 one fret lower. Darker; heard in lonesome songs.' },
  { id: 'majpent', name: 'Major pentatonic', offs: [0, 2, 4, 7, 9], about: 'Five notes: major without its 4 and 7. A lot of bluegrass melody and banjo rolls live here.' },
  { id: 'minpent', name: 'Minor pentatonic', offs: [0, 3, 5, 7, 10], about: 'Five notes with a ♭3 and ♭7. Bluesy.' },
  { id: 'blues', name: 'Blues', offs: [0, 3, 5, 6, 7, 10], about: 'Minor pentatonic plus a ♭5. Gritty.' },
  { id: 'mixo', name: 'Mixolydian', offs: [0, 2, 4, 5, 7, 9, 10], about: 'Major with a ♭7: the old-time twang of tunes like “Old Joe Clark”.' },
  { id: 'dorian', name: 'Dorian', offs: [0, 2, 3, 5, 7, 9, 10], about: 'Minor with a regular 6: minor, but brighter, like “Shady Grove”.' },
];

// Major scale offsets by degree; anything one fret below a degree is that degree, flatted.
const MAJ = [0, 2, 4, 5, 7, 9, 11];
const degreeOf = (o: number) => { const i = MAJ.indexOf(o); return i >= 0 ? { n: i + 1, flat: false } : { n: MAJ.indexOf(o + 1) + 1, flat: true }; };

export type ScaleNote = { off: number; label: string; name: string; altered: boolean };
export type Built = { notes: ScaleNote[]; gaps: number[]; string: number; frets: number[]; changed: { from: string; to: string }[] };

export function buildScale(rootN: string, sp: string, type: ScaleType): Built {
  const major = majorScaleOf(rootN, sp[0]);
  const notes = type.offs.map(off => {
    const d = degreeOf(off), n = NAMES[(PC(rootN) + off) % 12], sp1 = spellIn(major[d.n - 1][0], n);
    // Names like F♭ or B𝄫 are correct but hard to read, so those fall back to the plain name.
    const name = /𝄫|𝄪|^(F♭|C♭|E♯|B♯)$/.test(sp1) ? (sp.includes('♭') ? flat(n) : sharp(n)) : sp1;
    return { off, label: `${d.flat ? '♭' : ''}${d.n}`, name, altered: d.flat };
  });
  const all = [...type.offs, 12], gaps = all.slice(1).map((o, i) => o - all[i]);
  const at = scaleOnString(rootN);
  const changed = notes.filter(n => n.altered).map(n => ({ from: major[Number(n.label.slice(1)) - 1], to: n.name }));
  return { notes, gaps, string: at.s, frets: [...type.offs, 12].map(o => at.f + o), changed };
}
