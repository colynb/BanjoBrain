import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIA, GMAJ, POS, chordDef, chordShape, chordState, nameChord, pitch, scaleOnString, majorScaleOf, areaIdx, posShape } from './learn/music.ts';
import { pitchAt } from './pitch-model.ts';

test('Learn pitch model matches the app pitch model, including the short 5th string', () => {
  for (const s of [1, 2, 3, 4, 5] as const) for (let f = s === 5 ? 5 : 0; f <= 22; f++) assert.equal(pitch(s, f).midi, pitchAt({ string: s, fret: f }).midi);
  assert.equal(pitch(5, 5).name, 'G');
  assert.deepEqual(GMAJ, [0, 2, 4, 5, 7, 9, 11, 12]);
});

test('major and minor triads use the chord’s own root (0/4/7 and 0/3/7)', () => {
  assert.deepEqual(chordDef('A').sp, ['A', 'C♯', 'E']);
  assert.deepEqual(chordDef('E', 'min').sp, ['E', 'G', 'B']);
  assert.deepEqual(chordDef('G', 'min').sp, ['G', 'B♭', 'D']);
  assert.equal(nameChord(['F#', 'A', 'C'])?.label, 'F♯ diminished');
  assert.equal(nameChord(['A#', 'D', 'F'])?.label, 'B♭ major');
  assert.equal(nameChord(['G', 'B']), null);
});

test('chord builder recognizes open G and the three movable shapes', () => {
  const open = chordState({ 4: 0, 3: 0, 2: 0, 1: 0 }, 'G');
  assert.deepEqual(open.degs, [0, 1, 2]);
  assert.equal(chordShape({ 4: 5, 3: 4, 2: 3, 1: 5 }, chordState({ 4: 5, 3: 4, 2: 3, 1: 5 }, 'G')), 'F shape');
  assert.equal(chordShape({ 4: 9, 3: 7, 2: 8, 1: 9 }, chordState({ 4: 9, 3: 7, 2: 8, 1: 9 }, 'G')), 'D shape');
  assert.equal(chordShape({ 4: 12, 3: 12, 2: 12, 1: 12 }, chordState({ 4: 12, 3: 12, 2: 12, 1: 12 }, 'G')), 'barre shape');
});

test('flip-step positions in Minor Chords spell their major chord', () => {
  const spots: [string, number[][]][] = [['E', [[2, 1, 0, 2], [6, 4, 5, 6], [9, 9, 9, 9], [14, 13, 12, 14]]], ['A', [[2, 2, 2, 2], [7, 6, 5, 7], [11, 9, 10, 11], [14, 14, 14, 14]]], ['B', [[4, 4, 0, 1], [4, 4, 4, 4], [9, 8, 7, 9], [13, 11, 12, 13]]]];
  for (const [root, list] of spots) for (const frets of list) {
    const c = chordState({ 4: frets[0], 3: frets[1], 2: frets[2], 1: frets[3] }, root);
    assert.equal(c.bad.length, 0, `${root} ${frets}`); assert.deepEqual(c.degs, [0, 1, 2], `${root} ${frets}`);
  }
});

test('chords from G major: qualities, usual shapes and Near the nut fit frets 0–4', () => {
  assert.deepEqual(DIA.map(c => c.name), ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F♯dim']);
  for (const c of DIA) assert.deepEqual(c.shape.map(([s, f]) => pitch(s, f).name), c.t);
  const nut = DIA.map(c => posShape(POS[c.i][areaIdx(c.i, 'nut')]).map(x => x[1]));
  assert.ok(nut.flat().every(f => f >= 0 && f <= 4));
});

test('See the scale picks the lowest-fret long string and spells by letter', () => {
  assert.deepEqual(majorScaleOf('A#', 'B♭'), ['B♭', 'C', 'D', 'E♭', 'F', 'G', 'A']);
  assert.deepEqual(scaleOnString('G'), { s: 3, f: 0, frets: [0, 2, 4, 5, 7, 9, 11, 12] });
});
