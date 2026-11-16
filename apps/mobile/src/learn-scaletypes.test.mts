import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCALE_TYPES, buildScale } from './learn/scaletypes.ts';
import { ROOTS } from './learn/recipes.ts';
import { PC, pitch } from './learn/music.ts';

const T = (id: string) => SCALE_TYPES.find(t => t.id === id)!;
const names = (id: string, root = 'G', sp = 'G') => buildScale(root, sp, T(id)).notes.map(n => n.name).join(' ');
const labels = (id: string) => buildScale('G', 'G', T(id)).notes.map(n => n.label).join(' ');

test('G scales are spelled and numbered against G major', () => {
  assert.equal(names('major'), 'G A B C D E F♯');
  assert.equal(names('minor'), 'G A B♭ C D E♭ F');
  assert.equal(names('majpent'), 'G A B D E');
  assert.equal(names('minpent'), 'G B♭ C D F');
  assert.equal(names('blues'), 'G B♭ C D♭ D F');
  assert.equal(names('mixo'), 'G A B C D E F');
  assert.equal(names('dorian'), 'G A B♭ C D E F');
  assert.equal(labels('minor'), '1 2 ♭3 4 5 ♭6 ♭7');
  assert.equal(labels('blues'), '1 ♭3 4 ♭5 5 ♭7');
  assert.equal(labels('mixo'), '1 2 3 4 5 6 ♭7');
});

test('D Mixolydian is G major played from D, as the scale names sheet says', () => {
  assert.equal(names('mixo', 'D', 'D'), 'D E F♯ G A B C');
});

test('every scale climbs one string, an octave in all, with each fret the right note', () => {
  for (const [rootN, sp] of ROOTS) for (const t of SCALE_TYPES) {
    const b = buildScale(rootN, sp, t);
    assert.equal(b.gaps.reduce((a, x) => a + x, 0), 12, `${sp} ${t.name}`);
    assert.equal(b.frets[b.frets.length - 1] - b.frets[0], 12);
    b.notes.forEach((n, i) => assert.equal(PC(pitch(b.string, b.frets[i]).name), (PC(rootN) + n.off) % 12, `${sp} ${t.name} note ${n.label}`));
    assert.ok(b.notes.every(n => !/𝄫|𝄪/.test(n.name)), `${sp} ${t.name} uses plain names`);
  }
});

import { scaleTriads } from './learn/scaletypes.ts';
const triads = (id: string, root = 'G', sp = 'G') => { const t = SCALE_TYPES.find(x => x.id === id)!, b = buildScale(root, sp, t); return scaleTriads(root, sp, t, b.frets, b.string); };

test('G major triads sit on the top three strings in the lessons\' usual spots', () => {
  const l = triads('major');
  assert.deepEqual(l.map(t => t!.name), ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F♯dim']);
  assert.deepEqual(l.map(t => t!.frets.join('-')), ['0-0-0', '2-1-2', '4-3-4', '5-5-5', '7-7-7', '9-8-9', '11-10-10']);
});

test('every triad voicing has exactly its three notes, one per string, within one hand position', () => {
  for (const [rootN, sp] of ROOTS) for (const t of SCALE_TYPES) {
    const b = buildScale(rootN, sp, t);
    for (const tr of scaleTriads(rootN, sp, t, b.frets, b.string)) {
      if (!tr) { assert.equal(t.id, 'blues'); continue; }
      assert.equal(tr.frets.length, 3, `${sp} ${t.name}: ${tr.name} has a voicing`);
      const pcs = tr.frets.map((f, j) => PC(pitch([3, 2, 1][j], f).name)), want = tr.tones.map(x => (PC(rootN) + x.off) % 12);
      assert.deepEqual([...new Set(pcs)].sort(), [...new Set(want)].sort(), `${sp} ${t.name}: ${tr.name}`);
    }
  }
});

test('pentatonic and blues borrow their parent scale\'s chords', () => {
  assert.deepEqual(triads('majpent').map(t => t!.name), ['G', 'Am', 'Bm', 'D', 'Em']);
  assert.deepEqual(triads('minor').map(t => t!.name), ['Gm', 'Adim', 'B♭', 'Cm', 'Dm', 'E♭', 'F']);
  assert.deepEqual(triads('blues').map(t => t?.name ?? '-'), ['Gm', 'B♭', 'Cm', '-', 'Dm', 'F']); // the ♭5 is a passing note
});
