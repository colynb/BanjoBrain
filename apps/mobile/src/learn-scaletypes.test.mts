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
