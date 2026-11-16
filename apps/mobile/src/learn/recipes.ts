// Chord recipes: start from any major chord, then apply one rule to get its minor, 7th or diminished.
// Pure logic, no React, so the voicings can be tested. Draft content pending musical review.
import { NAMES, PC, flat, majorScaleOf, pitch, sharp, spellIn, type Pos } from './music.ts';

export type Change = 'min' | '7' | 'dim';
// Root note (sharp name used by the pitch model) and how the chord is written.
export const ROOTS: [string, string][] = [['C', 'C'], ['C#', 'D♭'], ['D', 'D'], ['D#', 'E♭'], ['E', 'E'], ['F', 'F'], ['F#', 'F♯'], ['G', 'G'], ['G#', 'A♭'], ['A', 'A'], ['A#', 'B♭'], ['B', 'B']];
export const CHANGES: { id: Change; name: string; suffix: string; recipe: string; rule: string }[] = [
  { id: 'min', name: 'Minor', suffix: 'm', recipe: '1 · ♭3 · 5', rule: 'Lower the 3 one fret.' },
  { id: '7', name: '7th', suffix: '7', recipe: '1 · 3 · 5 · ♭7', rule: 'Add the ♭7: two frets below the root, or three frets above the 5. Move a doubled note there.' },
  { id: 'dim', name: 'Diminished', suffix: 'dim', recipe: '1 · ♭3 · ♭5', rule: 'Lower the 3 and the 5 one fret.' },
];

// Degrees as chromatic offsets from the root, and their labels.
const MAJ = [0, 4, 7], LAB: Record<number, string> = { 0: '1', 3: '♭3', 4: '3', 6: '♭5', 7: '5', 10: '♭7' };
export type Note = { s: number; f: number; deg: string; name: string };
export type Move = { s: number; from: number; to: number; fromName: string; toName: string };
export type Recipe = { title: string; name: string; frets: string; major: Note[]; result: Note[]; moves: Move[]; majorNotes: string[]; resultNotes: string[]; scale: string[]; used: number[]; flat: number[] };
// Which scale notes (0-based: 0 = note 1) each chord uses, and which of those it lowers one fret.
const USED: Record<Change, number[]> = { min: [0, 2, 4], '7': [0, 2, 4, 6], dim: [0, 2, 4] }, FLAT: Record<Change, number[]> = { min: [2], '7': [6], dim: [2, 4] };

const off = (root: string, s: number, f: number) => (PC(pitch(s, f).name) - PC(root) + 12) % 12;

// The three movable major shapes, named by their notes on strings 3, 2 and 1 (the 4th string doubles one of them).
export type ShapeId = 'barre' | 'd' | 'f';
export const SHAPES: { id: ShapeId; name: string; top: number[] }[] = [
  { id: 'barre', name: 'Barre', top: [0, 4, 7] }, // 1 · 3 · 5
  { id: 'd', name: 'D shape', top: [7, 0, 4] }, // 5 · 1 · 3
  { id: 'f', name: 'F shape', top: [4, 7, 0] }, // 3 · 5 · 1
];

export const recipe = (rootN: string, sp: string, change: Change, shape: ShapeId = 'barre'): Recipe => recipes(rootN, sp, change).find(r => r.shape === shape)!.recipe;

// One recipe per shape: the lowest place on the neck where that major shape takes the rule.
export function recipes(rootN: string, sp: string, change: Change): { shape: ShapeId; name: string; recipe: Recipe }[] {
  const sc = majorScaleOf(rootN, sp[0]);
  // Spell each degree from its own scale letter: the ♭3 of G is B♭, not A♯.
  // Names like F♭ or B𝄫 are correct but hard to read, so those fall back to the plain name.
  const nameOf = (o: number) => {
    const i = { 0: 0, 3: 2, 4: 2, 6: 4, 7: 4, 10: 6 }[o]!, n = NAMES[(PC(rootN) + o) % 12], sp1 = spellIn(sc[i][0], n);
    return /𝄫|𝄪|^(F♭|C♭|E♯|B♯)$/.test(sp1) ? (sp.includes('♭') ? flat(n) : sharp(n)) : sp1;
  };
  const note = (s: number, f: number): Note => { const o = off(rootN, s, f); return { s, f, deg: LAB[o], name: nameOf(o) }; };
  const span = (fr: number[]) => { const x = fr.filter(f => f > 0); return x.length ? Math.max(...x) - Math.min(...x) : 0; };
  const tones = (s: number) => [...Array(15).keys()].filter(f => MAJ.includes(off(rootN, s, f)));

  return SHAPES.map(sh => {
    let best: { fr: number[]; to: number[]; score: number } | null = null;
    for (const a of tones(4)) for (const b of tones(3)) for (const c of tones(2)) for (const d of tones(1)) {
      const fr = [a, b, c, d], os = fr.map((f, k) => off(rootN, 4 - k, f));
      if (span(fr) > 3 || os.slice(1).join() !== sh.top.join()) continue;
      // Each way of applying the rule. The ♭7 is two frets below the root or three above the 5: a 7th moves a
      // doubled root down 2, or a 5 up 3 (the barre-plus-pinky move; in the D shape the 5 isn't doubled, and
      // a 7th chord can leave its 5 out).
      const tries: [number[], number][] = [];
      if (change !== '7') tries.push([fr.map((f, k) => (os[k] === 4 || (change === 'dim' && os[k] === 7) ? f - 1 : f)), 0]);
      else {
        const nRoot = os.filter(x => x === 0).length, n5 = os.filter(x => x === 7).length;
        for (const k of [3, 2, 1, 0]) { // 1st string first: the pinky
          if (os[k] === 0 && nRoot >= 2) tries.push([fr.map((f, j) => (j === k ? f - 2 : f)), 0]);
          if (os[k] === 7) tries.push([fr.map((f, j) => (j === k ? f + 3 : f)), n5 >= 2 ? 1 : 2]);
        }
      }
      for (const [to, pref] of tries) {
        if (to.some(f => f < 0) || span(to) > 3) continue;
        // Open strings only near the nut, so the hand isn't asked to mix fret 0 with fret 11.
        if ([...fr, ...to].includes(0) && Math.max(...fr, ...to) > 5) continue;
        // Prefer the 4th string doubling the 1st, as in the shapes chart (barre 5·1·3·5, D 3·5·1·3, F 1·3·5·1).
        const score = Math.max(...fr, ...to) * 10 + pref * 3 + span(to) + (os[0] === os[3] ? 0 : 2);
        if (!best || score < best.score) best = { fr, to, score };
      }
    }
    return { shape: sh.id, name: sh.name, recipe: build(best!.fr, best!.to) };
  });

  function build(fr: number[], to: number[]): Recipe {
  const strings = [4, 3, 2, 1];
  const major = fr.map((f, k) => note(strings[k], f)), result = to.map((f, k) => note(strings[k], f));
  const moves = fr.flatMap((f, k) => (f === to[k] ? [] : [{ s: strings[k], from: f, to: to[k], fromName: major[k].name, toName: result[k].name }]));
  const suffix = CHANGES.find(c => c.id === change)!.suffix, uniq = (l: Note[]) => [...new Set([...l].sort((a, b) => order(a.deg) - order(b.deg)).map(n => n.name))];
  return { title: `${sp} major`, name: `${sp}${suffix}`, frets: to.join('-'), major, result, moves, majorNotes: uniq(major), resultNotes: uniq(result), scale: sc, used: USED[change], flat: FLAT[change] };
  }
}
const order = (d: string) => ['1', '♭3', '3', '♭5', '5', '♭7'].indexOf(d);
export const midis = (l: Note[] | Pos[]) => l.map(n => (Array.isArray(n) ? pitch(n[0], n[1]).midi : pitch(n.s, n.f).midi));
