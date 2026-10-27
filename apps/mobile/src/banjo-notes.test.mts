import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { noteForString, chordNotes } from './banjo-notes.ts';
import type { Voicing } from './lessons';
const require=createRequire(import.meta.url);
const content: {voicings:Voicing[]}=require('./content/starter-v1.json');
const manifest: {samples:{note:string;file:string;sha256:string;bytes:number}[]}=require('../assets/audio/banjo/manifest.json');
for(const voicing of content.voicings) {
  test(`${voicing.id}: audio uses played pitches and omits the fifth string`,() => {
    assert.deepEqual(chordNotes(voicing),voicing.notes);
    assert.equal(noteForString(voicing,1),voicing.notes[3]);
    assert.equal(noteForString(voicing,4),voicing.notes[0]);
    assert.equal(noteForString(voicing,5),null);
    for(const note of chordNotes(voicing))assert.ok(manifest.samples.some(sample => sample.note===note));
  });
}
test('bundled sample bytes match the pinned source manifest',() => {
  for(const sample of manifest.samples) {
    const bytes=readFileSync(new URL(`../assets/audio/banjo/${sample.file}`,import.meta.url));
    assert.equal(bytes.byteLength,sample.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),sample.sha256);
  }
  assert.equal(manifest.samples.find(sample => sample.note==='F#4')?.file,'Gb4.mp3');
});
test('invalid string numbers cannot select an unrelated sample',() => {
  for(const invalid of [0,6,1.5,NaN])assert.throws(() => noteForString(content.voicings[0],invalid));
});
