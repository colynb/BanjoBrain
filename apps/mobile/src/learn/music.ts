// Music model for the Learn chapters. Ported from docs/design/prototypes/engaging-learn and kept in step with
// src/pitch-model.ts (standard open G: gDGBD, short 5th string starting at fret 5).
export type Str = 1 | 2 | 3 | 4 | 5;
export type Pos = [number, number]; // [string, fret]
export type Pick = Partial<Record<number, number>>; // string -> fret
export type Quality = 'maj' | 'min' | 'dim';

export const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
export const FLAT: Record<string, string> = { 'C#': 'Db', 'D#': 'Eb', 'F#': 'Gb', 'G#': 'Ab', 'A#': 'Bb' };
export const TUNING: Record<number, { midi: number; start: number }> = {
  1: { midi: 62, start: 0 }, 2: { midi: 59, start: 0 }, 3: { midi: 55, start: 0 }, 4: { midi: 50, start: 0 }, 5: { midi: 67, start: 5 },
};
export const MAX_FRET = 22;
export const NECK_L = 1150;
export const STEPS = [2, 2, 1, 2, 2, 2, 1];

export function pitch(s: number, f: number) {
  const t = TUNING[s];
  const m = t.midi + f - t.start;
  return { midi: m, name: NAMES[((m % 12) + 12) % 12] as string, oct: Math.floor(m / 12) - 1 };
}
export const sharp = (n: string) => n.replace('#', '♯');
export const flat = (n: string) => (FLAT[n] ? FLAT[n][0] + '♭' : n);
export const alias = (n: string) => (n.includes('#') ? `${sharp(n)}/${flat(n)}` : n);
export const PC = (n: string) => NAMES.indexOf(n as (typeof NAMES)[number]);
export const MAJOR: Record<string, string[]> = {
  G: ['G', 'A', 'B', 'C', 'D', 'E', 'F#'], C: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], D: ['D', 'E', 'F#', 'G', 'A', 'B', 'C#'],
  A: ['A', 'B', 'C#', 'D', 'E', 'F#', 'G#'], B: ['B', 'C#', 'D#', 'E', 'F#', 'G#', 'A#'], E: ['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#'],
  F: ['F', 'G', 'A', 'A#', 'C', 'D', 'E'],
};
export const spell = (root: string, n: string) => (root === 'F' && n === 'A#' ? 'B♭' : sharp(n));
export const ord = (n: number) => ['', '1st', '2nd', '3rd', '4th', '5th'][n];
export const NUMW = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
export const cap = (s: string) => s.replace(/^./, x => x.toUpperCase());
export const orList = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1]);
export const nameAt = (s: number, f: number) => sharp(pitch(s, f).name);
export const scaleFrom = (start: number) => STEPS.reduce((a, x) => [...a, a[a.length - 1] + x], [start]);
export const GMAJ = scaleFrom(0); // G major on string 3: 0 2 4 5 7 9 11 12
export const fretsOf = (s: number, note: string) => {
  const out: number[] = [];
  for (let f = TUNING[s].start; f <= MAX_FRET; f++) if (pitch(s, f).name === note) out.push(f);
  return out;
};
export function nudge(s: number, f: number, note: string) {
  const fs = fretsOf(s, note);
  if (!fs.length) return `That's ${alias(pitch(s, f).name)}.`;
  const t = fs.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a)), d = t - f;
  return `That's ${alias(pitch(s, f).name)}. ${sharp(note)} is ${Math.abs(d)} fret${Math.abs(d) > 1 ? 's' : ''} ${d > 0 ? 'higher' : 'lower'}.`;
}
export const at = (s: number, f: number) => `${ord(s)} string, ${f ? `fret ${f}` : 'open'}`;
export const listPick = (pk: Pick = {}): Pos[] => [4, 3, 2, 1].filter(s => pk[s] != null).map(s => [s, pk[s] as number]);

// Spell a pitch class with a given letter (B + A# → B♭), so minor thirds read as flats, not sharps.
const NAT: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const spellIn = (letter: string, n: string) => {
  const d = ((PC(n) - NAT[letter] + 18) % 12) - 6;
  return letter + (({ 1: '♯', [-1]: '♭', 2: '𝄪', [-2]: '𝄫' } as Record<number, string>)[d] || '');
};
// A chord = 1, 3, 5 of its root's major scale. Minor lowers the 3 by one fret, measured from the chord's own root.
export function chordDef(root: string, q: 'maj' | 'min' = 'maj') {
  const M = MAJOR[root], third = q === 'min' ? NAMES[(PC(M[2]) + 11) % 12] : M[2], t = [M[0], third, M[4]];
  return {
    t, q, lab: q === 'min' ? ['1', '♭3', '5'] : ['1', '3', '5'],
    sp: [spellIn(M[0][0], t[0]), spellIn(M[2][0], t[1]), spellIn(M[4][0], t[2])],
    name: `${root} ${q === 'min' ? 'minor' : 'major'}`, major3: spellIn(M[2][0], M[2]),
  };
}
export function chordState(pk: Pick, root: string, q: 'maj' | 'min' = 'maj') {
  const t = chordDef(root, q).t, strs = [4, 3, 2, 1];
  const n = (s: number) => pitch(s, pk[s] as number).name;
  const good = strs.filter(s => pk[s] != null && t.includes(n(s))), bad = strs.filter(s => pk[s] != null && !t.includes(n(s)));
  const degs = [0, 1, 2].filter(k => good.some(s => n(s) === t[k]));
  const fr = good.map(s => pk[s] as number).filter(f => f > 0);
  const counts = t.map(x => good.filter(s => n(s) === x).length);
  return { t, good, bad, degs, span: fr.length ? Math.max(...fr) - Math.min(...fr) : 0, open: good.filter(s => pk[s] === 0), counts };
}
// The three movable banjo major shapes, by chord degree on strings 4,3,2,1 (0=1, 1=3, 2=5)
export const SHAPES: [string, number[]][] = [['F shape', [0, 1, 2, 0]], ['D shape', [1, 2, 0, 1]], ['barre shape', [2, 0, 1, 2]]];
export function chordShape(pk: Pick, c: ReturnType<typeof chordState>) {
  if (c.span > 3 || c.good.length < 3) return null;
  const deg = (s: number) => c.t.indexOf(pitch(s, pk[s] as number).name);
  const m = SHAPES.find(([, d]) => c.good.every(s => d[4 - s] === deg(s)));
  return m ? m[0] : null;
}
export const stretchMsg = (span: number) => (span <= 4 ? '' : ` That's a stretch across ${span + 1} frets, though! After you recover from that extraordinary achievement, see if grouping the notes closer together feels better.`);

// Name a set of notes when they form a major, minor or diminished triad.
export type Named = { root: string; rootN: string; q: Quality; t: string[]; sp: string[]; label: string; lab: string[] };
export function nameChord(names: string[]): Named | null {
  const pcs = [...new Set(names.map(PC))];
  if (pcs.length !== 3) return null;
  for (const r of pcs) {
    const iv = pcs.map(p => (p - r + 12) % 12).sort((a, b) => a - b).join();
    if (iv === '0,4,7' || iv === '0,3,7' || iv === '0,3,6') {
      const q: Quality = iv === '0,4,7' ? 'maj' : iv === '0,3,7' ? 'min' : 'dim', rn = NAMES[r];
      const t = [r, (r + (q === 'maj' ? 4 : 3)) % 12, (r + (q === 'dim' ? 6 : 7)) % 12].map(x => NAMES[x] as string);
      // Conventional spelling: B♭, E♭, A♭, D♭ major; C♯, F♯, G♯, D♯ minor. Each note takes the next-but-one letter.
      const map: Record<string, string> = q === 'maj' ? { 'A#': 'B♭', 'D#': 'E♭', 'G#': 'A♭', 'C#': 'D♭', 'F#': 'F♯' } : q === 'min' ? { 'A#': 'B♭', 'D#': 'D♯', 'G#': 'G♯', 'C#': 'C♯', 'F#': 'F♯' } : { 'A#': 'A♯', 'D#': 'D♯', 'G#': 'G♯', 'C#': 'C♯', 'F#': 'F♯' };
      const nm = map[rn] || rn, LET = 'CDEFGAB', li = LET.indexOf(nm[0]);
      const sp = t.map((n, k) => spellIn(LET[(li + k * 2) % 7], n));
      return { root: MAJOR[rn] ? rn : 'G', rootN: rn, q, t, sp, label: `${sp[0]} ${q === 'maj' ? 'major' : q === 'min' ? 'minor' : 'diminished'}`, lab: q === 'maj' ? ['1', '3', '5'] : q === 'min' ? ['1', '♭3', '5'] : ['1', '♭3', '♭5'] };
    }
  }
  return null;
}

// Chapter 7: the seven chords of G major, built by taking every other scale note.
export const GSC = MAJOR.G.slice(0, 7);
const near = (open: string, n: string, r: number) => { const f = (PC(n) - PC(open) + 12) % 12; return f + 12 - r < Math.abs(f - r) ? f + 12 : f; };
export const DIA = GSC.map((n, i) => {
  const t = [0, 2, 4].map(k => GSC[(i + k) % 7]), g1 = (PC(t[1]) - PC(t[0]) + 12) % 12, g2 = (PC(t[2]) - PC(t[1]) + 12) % 12;
  const q: Quality = g1 === 4 ? 'maj' : g2 === 4 ? 'min' : 'dim', r = (PC(t[0]) - PC('G') + 12) % 12;
  return {
    i, t, q, g1, g2, lab: q === 'maj' ? ['1', '3', '5'] : q === 'min' ? ['1', '♭3', '5'] : ['1', '♭3', '♭5'],
    name: sharp(t[0]) + (q === 'maj' ? '' : q === 'min' ? 'm' : 'dim'), full: `${sharp(t[0])} ${q === 'maj' ? 'major' : q === 'min' ? 'minor' : 'diminished'}`,
    shape: [[3, r], [2, near('B', t[1], r)], [1, near('D', t[2], r)]] as Pos[],
  };
});
// Every close shape of each chord on the top three strings, from the nut through fret 12, sorted up the neck.
export const POS = DIA.map(c => {
  const out: number[][] = [];
  for (let r = 0; r < 3; r++) {
    const n = [0, 1, 2].map(k => c.t[(r + k) % 3]);
    for (let f3 = 0; f3 <= MAX_FRET; f3++) {
      if (pitch(3, f3).name !== n[0]) continue;
      const p2 = pitch(3, f3).midi + (PC(n[1]) - PC(n[0]) + 12) % 12, p1 = p2 + (PC(n[2]) - PC(n[1]) + 12) % 12;
      const f2 = p2 - pitch(2, 0).midi, f1 = p1 - pitch(1, 0).midi;
      if (f2 >= 0 && f1 >= 0 && Math.max(f2, f1) <= MAX_FRET && Math.min(f3, f2, f1) <= 12) out.push([f3, f2, f1]);
    }
  }
  return out.sort((a, b) => Math.min(...a) - Math.min(...b) || a[0] - b[0]);
});
export const posShape = (p: number[]): Pos[] => [[3, p[0]], [2, p[1]], [1, p[2]]];
export const shapeMid = (sh: Pos[]) => { const f = sh.map(x => x[1]); return (Math.min(...f) + Math.max(...f)) / 2; };
export const AREAS: [string, string][] = [['usual', 'Usual'], ['nut', 'Near the nut'], ['mid', 'Middle'], ['high', 'High']];
const AREA_C: Record<string, number> = { nut: 1, mid: 6, high: 11 };
export const usualIdx = (i: number) => POS[i].findIndex(p => p.join() === DIA[i].shape.map(x => x[1]).join());
export const areaIdx = (i: number, a: string) => {
  if (!AREA_C[a]) return usualIdx(i);
  let b = 0;
  POS[i].forEach((p, k) => { if (Math.abs(Math.min(...p) - AREA_C[a]) < Math.abs(Math.min(...POS[i][b]) - AREA_C[a])) b = k; });
  return b;
};
// Bass notes for the boom: the chord's root and 5, placed low (D3 up to C♯4)
export const bassOf = (n: string) => 50 + ((PC(n) - PC('D') + 12) % 12);

// "See the scale": a root's major scale, spelled from the chord's own letter, and where to play it on one string.
export function majorScaleOf(rootN: string, sp0: string) {
  const r = PC(rootN), LET = 'CDEFGAB', li = LET.indexOf(sp0[0]);
  return [0, 2, 4, 5, 7, 9, 11].map((k, i) => spellIn(LET[(li + i) % 7], NAMES[(r + k) % 12]));
}
export function scaleOnString(rootN: string) {
  let best: { s: number; f: number } | null = null;
  for (const s of [4, 3, 2, 1]) { const f = (PC(rootN) - PC(pitch(s, 0).name) + 12) % 12; if (!best || f < best.f) best = { s, f }; }
  return { ...best!, frets: [0, 2, 4, 5, 7, 9, 11, 12].map(k => best!.f + k) };
}
