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

// ---------- Chords from the scale ----------
// Each scale note gets a triad: that note plus every other note above it in the scale. Pentatonic and blues scales have
// gaps that make odd stacks, so they borrow the chords of their parent scale (major, or natural minor).
const PARENT: Record<string, string> = { majpent: 'major', minpent: 'minor', blues: 'minor' };
export type Triad = { name: string; tones: { off: number; label: string; name: string }[]; frets: number[] }; // frets: strings 3, 2, 1
const QUAL: Record<string, [string, string[]]> = { '4,7': ['', ['1', '3', '5']], '3,7': ['m', ['1', '♭3', '5']], '3,6': ['dim', ['1', '♭3', '♭5']], '4,8': ['+', ['1', '3', '♯5']] };

// A note outside the parent scale (the blues ♭5) is a passing note with no chord of its own: null.
export function scaleTriads(rootN: string, sp: string, type: ScaleType, frets: number[], string: number): (Triad | null)[] {
  const parent = SCALE_TYPES.find(t => t.id === (PARENT[type.id] ?? type.id))!, pb = buildScale(rootN, sp, parent), P = parent.offs, n = P.length;
  const top = [3, 2, 1], openMidi = (s: number) => ({ 3: 55, 2: 59, 1: 62 } as Record<number, number>)[s];
  const scaleMidi = (k: number) => ({ 4: 50, 3: 55, 2: 59, 1: 62 } as Record<number, number>)[string] + frets[k];
  return type.offs.map((off, k) => {
    const i = P.indexOf(off);
    if (i < 0) return null;
    const st = [0, 2, 4].map(j => ({ off: P[(i + j) % n] + (i + j >= n ? 12 : 0), name: pb.notes[(i + j) % n].name }));
    const [q, labels] = QUAL[`${st[1].off - st[0].off},${st[2].off - st[0].off}`];
    const pcs = st.map(t => (PC(rootN) + t.off) % 12);
    // A voicing on the top three strings, one note each, near where this scale note sits on the neck.
    const target = ((scaleMidi(k) - 55) % 12 + 12) % 12 + Math.floor(frets[k] / 12) * 12;
    let best: number[] = [], bestScore = Infinity;
    const opts = (s: number) => [...Array(16).keys()].filter(f => pcs.includes((openMidi(s) + f) % 12));
    for (const a of opts(3)) for (const b of opts(2)) for (const c of opts(1)) {
      const fr = [a, b, c], got = new Set(fr.map((f, j) => (openMidi(top[j]) + f) % 12)), x = fr.filter(f => f > 0);
      const span = x.length ? Math.max(...x) - Math.min(...x) : 0;
      if (got.size < 3 || span > 3 || (fr.includes(0) && Math.max(...fr) > 5)) continue;
      const score = Math.abs(fr.reduce((s2, f) => s2 + f, 0) / 3 - target) * 4 + span;
      if (score < bestScore) { bestScore = score; best = fr; }
    }
    return { name: `${st[0].name}${q}`, tones: st.map((t, j) => ({ off: t.off, label: labels[j], name: t.name })), frets: best };
  });
}
