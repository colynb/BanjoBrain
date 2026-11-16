import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHANGES, ROOTS, SHAPES, recipe, recipes } from './learn/recipes.ts';
import { PC, pitch } from './learn/music.ts';

// A 7th chord may leave out its 5 (the D shape has only one 5 to move); everything else must be complete.
const WANT: Record<string, number[][]> = { min: [[0, 3, 7]], '7': [[0, 4, 7, 10], [0, 4, 10]], dim: [[0, 3, 6]] };

test('every root, change and shape gives a playable voicing with the right notes', () => {
  for (const [rootN, sp] of ROOTS) for (const c of CHANGES) for (const { shape, recipe: r } of recipes(rootN, sp, c.id)) {
    const off = (l: { s: number; f: number }[]) => [...new Set(l.map(n => (PC(pitch(n.s, n.f).name) - PC(rootN) + 12) % 12))].sort((x, y) => x - y);
    const top = (l: { s: number; f: number }[]) => l.slice(1).map(n => (PC(pitch(n.s, n.f).name) - PC(rootN) + 12) % 12);
    assert.deepEqual(off(r.major), [0, 4, 7], `${sp} major`);
    assert.deepEqual(top(r.major), SHAPES.find(s => s.id === shape)!.top, `${sp} ${shape} is that shape on strings 3, 2, 1`);
    assert.ok(WANT[c.id].some(w => w.join() === off(r.result).join()), `${r.name} ${shape}`);
    assert.ok(r.moves.length >= 1, `${r.name} moves at least one note`);
    // Minor and dim lower notes one fret; a 7th moves a root down 2 or a 5 up 3.
    for (const m of r.moves) assert.ok(c.id === '7' ? (m.from - m.to === 2 && m.fromName === sp) || m.to - m.from === 3 : m.from - m.to === 1, `${r.name} ${r.frets}: ${c.rule}`);
    const fretted = r.result.map(n => n.f).filter(f => f > 0);
    assert.ok(!fretted.length || Math.max(...fretted) - Math.min(...fretted) <= 3, `${r.name} fits one hand position`);
    assert.ok(r.resultNotes.every(n => !/𝄫|𝄪|F♭|C♭/.test(n)), `${r.name} uses plain note names`);
  }
});

test('G, the default, starts from the barre', () => {
  const m = recipe('G', 'G', 'min');
  assert.equal(m.name, 'Gm');
  assert.equal(m.frets, '12-12-11-12');
  assert.deepEqual(m.resultNotes, ['G', 'B♭', 'D']);
  assert.deepEqual(m.moves.map(x => [x.fromName, x.toName]), [['B', 'B♭']]);
  assert.deepEqual(recipe('G', 'G', 'dim').resultNotes, ['G', 'B♭', 'D♭']);
  assert.deepEqual(recipe('G', 'G', '7').resultNotes, ['G', 'B', 'D', 'F']);
});

test('the shapes match the lessons', () => {
  assert.equal(recipe('D', 'D', '7', 'd').frets, '0-2-1-4'); // the full D7 from Seventh Chords
  assert.equal(recipe('D', 'D', '7', 'barre').frets, '7-7-7-10'); // barre at 7, pinky at 10
  assert.equal(recipe('C', 'C', '7', 'barre').frets, '5-5-5-8'); // barre at 5, pinky at 8 is C7
  assert.equal(recipe('B', 'B', 'min', 'barre').frets, '4-4-3-4');
});

test('flat roots are spelled with flats', () => {
  assert.deepEqual(recipe('A#', 'B♭', 'min').resultNotes, ['B♭', 'D♭', 'F']);
  assert.deepEqual(recipe('D#', 'E♭', '7').resultNotes, ['E♭', 'G', 'B♭', 'D♭']);
});
