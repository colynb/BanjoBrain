import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boardFret, checkBreak, scheduleBreak, type Break, type BreakNote } from './learn/breaks.ts';
import { pitch } from './learn/music.ts';

const foggy: Break = JSON.parse(readFileSync(new URL('./learn/breaks/foggy-mountain-special.json', import.meta.url), 'utf8'));

// A tiny hand-built break: start beat, string, fret and an optional technique.
const note = (start: number, string: number, fret: number, more: Partial<BreakNote> = {}): BreakNote => {
  const midi = pitch(string, boardFret(string, fret)).midi;
  return { measure: 1, beat: start + 1, start, duration: 0.5, string, fret, midi, note: String(midi), sample: '', ...more };
};
const mini = (events: BreakNote[]): Break => ({ title: 't', tempo: 120, timeSignature: [4, 4], lengthBeats: 4, events, warnings: [] });

test('the converted Foggy Mountain break matches open-G banjo pitches', () => {
  assert.deepEqual(checkBreak(foggy), []);
  assert.equal(foggy.events.length, 71);
  const fifth = foggy.events.find(e => e.string === 5)!;
  assert.equal(fifth.note, 'G4'); // Guitar Pro's export had this string tuned to D
  assert.equal(boardFret(5, 0), 5);
});

test('checkBreak catches a wrong pitch, a missing 5th-string fret and a hammer-on from nowhere', () => {
  const bad = structuredClone(foggy);
  bad.events[0].midi += 1;
  bad.events[1] = { ...bad.events[1], string: 5, fret: 3 };
  assert.equal(checkBreak(bad).length, 2);
  assert.equal(checkBreak(mini([note(0, 3, 2, { legato: 'hammer' })])).length, 1);
});

test('timing follows the tempo, and a note rings until its string is picked again', () => {
  const { voices, cues } = scheduleBreak(foggy, 120);
  assert.equal(voices[1].at, 0.25); // second eighth note at 120 bpm
  assert.equal(voices[0].ring, 0.25); // string 1 is picked again on the next eighth
  assert.equal(cues.length, 71);
  assert.equal(scheduleBreak(foggy, 60).voices[1].at, 0.5);
});

test('a bend pushes the pitch up, and a tied release lets it back down', () => {
  const { voices } = scheduleBreak(foggy, 120);
  assert.deepEqual(voices[2].pitch, [{ t: 0, cents: 0 }, { t: 0.08, cents: 50, glide: true }]);
  const released = voices.find(v => v.pitch.length === 4)!;
  assert.deepEqual(released.pitch.slice(2), [{ t: 0.25, cents: 50 }, { t: 0.33, cents: 0, glide: true }]);
});

test('hammer-ons and pull-offs change the ringing string instead of picking again', () => {
  // 3rd string: open, hammer to 2, pull back to open, then picked again.
  const { voices, cues } = scheduleBreak(mini([note(0, 3, 0), note(0.5, 3, 2, { legato: 'hammer' }), note(1, 3, 0, { legato: 'pull' }), note(1.5, 3, 0)]), 120);
  assert.equal(voices.length, 2);
  assert.deepEqual(voices[0].pitch, [{ t: 0.25, cents: 200 }, { t: 0.5, cents: 0 }]);
  assert.equal(voices[0].ring, 0.75); // until the next pick on the 3rd string
  assert.deepEqual(cues.map(c => c.at), [0, 0.25, 0.5, 0.75]);
});

test('a slide glides into the arriving note, and a grace note comes just before its beat', () => {
  // The Scruggs 2-to-3 slide on the 3rd string, as a grace note into beat 2.
  const { voices, cues } = scheduleBreak(mini([note(1, 3, 2, { grace: true, duration: 0 }), note(1, 3, 3, { legato: 'slide' })]), 120);
  assert.equal(voices.length, 1);
  const r = (x: number) => Math.round(x * 1000) / 1000;
  assert.equal(r(voices[0].at), 0.36); // 0.14 s before beat 2, whatever the tempo
  // Fret 2 rings briefly, then glides up to fret 3 over 0.1 s, arriving on the beat.
  assert.deepEqual(voices[0].pitch.map(p => ({ ...p, t: r(p.t) })), [{ t: 0.04, cents: 0 }, { t: 0.14, cents: 100, glide: true }]);
  assert.deepEqual(cues.map(c => r(c.at)), [0.36, 0.5]);
});

test('a grace slide on the very first beat starts the break a little later instead of losing the slide', () => {
  const { voices, cues } = scheduleBreak(mini([note(0, 1, 2, { grace: true, duration: 0 }), note(0, 1, 5, { legato: 'slide' }), note(1, 5, 0)]), 120);
  const r = (x: number) => Math.round(x * 1000) / 1000;
  assert.deepEqual(cues.map(c => r(c.at)), [0, 0.14, 0.64]);
  assert.deepEqual(voices[0].pitch.map(p => ({ ...p, t: r(p.t) })), [{ t: 0.04, cents: 0 }, { t: 0.14, cents: 300, glide: true }]);
});

// The real Guitar Pro 8 export of each technique (scripts/musicxml-to-break.py on a hand-made test file).
const techniques: Break = JSON.parse(readFileSync(new URL('./learn/breaks/technique-test.json', import.meta.url), 'utf8'));

test('Guitar Pro slides, hammer-ons and pinches convert to the right techniques', () => {
  assert.deepEqual(checkBreak(techniques), []);
  assert.deepEqual(techniques.warnings, []); // the 5th string is tuned to g in this file
  const tag = techniques.events.map(e => `${e.string}/${e.fret}${e.legato ? ' ' + e.legato : ''}${e.shift ? ' shift' : ''}`);
  assert.deepEqual(tag, ['1/2', '1/3 slide', '2/2', '2/3 shift', '3/2', '3/3 hammer', '1/0', '4/2', '4/3 hammer', '2/2', '2/3']);
  // Bar 2 beat 2: the open 1st string is picked together with the 3rd-string hammer-on.
  const pinch = techniques.events.filter(e => e.measure === 2 && e.beat === 2);
  assert.deepEqual(pinch.map(e => [e.string, e.legato ?? 'picked']), [[3, 'hammer'], [1, 'picked']]);
});

test('a legato slide glides without a pick; a shift slide glides and then picks', () => {
  const { voices } = scheduleBreak(techniques, 120);
  const s1 = voices.filter(v => v.string === 1), s2 = voices.filter(v => v.string === 2);
  assert.deepEqual(s1[0].pitch, [{ t: 0.4, cents: 0 }, { t: 0.5, cents: 100, glide: true }]); // 1st string 2 → 3, one pick
  assert.equal(s2[0].pitch.at(-1)!.cents, 100); // 2nd string glides 2 → 3 ...
  assert.equal(s2[1].at, 1.5); // ... and the 3 is picked again
  assert.deepEqual(s2[2].pitch.at(-1), { t: 0.08, cents: 200, glide: true }); // the full bend in bar 3
});

// A full Guitar Pro tune: two tracks, repeats, and the transcriber's own slide and slur choices.
// Bars 1-4 (the part that opens with the grace-note slide) repeat, then bars 5-8 (the A part) repeat.
const cripple: Break = JSON.parse(readFileSync(new URL('./learn/breaks/cripple-creek.json', import.meta.url), 'utf8'));

test('Cripple Creek plays the banjo track with both sections repeated', () => {
  assert.deepEqual(checkBreak(cripple), []);
  assert.deepEqual(cripple.skippedTracks, ['Rhythm Guitar']);
  assert.equal(cripple.lengthBeats, 64); // 8 written bars, each part played twice
  const bar1 = cripple.events.filter(e => e.measure === 1);
  assert.equal(bar1.filter(e => !e.pass).length, bar1.filter(e => e.pass === 2).length);
  assert.equal(cripple.events.find(e => e.measure === 1 && e.pass === 2)!.start, 16); // after the first pass of bars 1-4
  assert.equal(cripple.events.find(e => e.measure === 5)!.start, 32); // the A part starts after both passes of bars 1-4
});

test('Cripple Creek slurs and slides are read the way they are played', () => {
  const at = (m: number, beat: number, s: number) => cripple.events.find(e => e.measure === m && e.beat === beat && e.string === s && !e.pass)!;
  assert.equal(at(3, 3.25, 3).legato, 'pull'); // written as a hammer-on, but 2 to 0 is a pull-off
  assert.equal(at(7, 3.25, 3).legato, 'pull'); // a "slide" to the open string
  assert.equal(at(4, 1.5, 4).legato, 'hammer');
  // The transcriber marked the 2-3 slides as shift slides; converted with --legato-slides they play as one pick, as Scruggs does.
  assert.equal((cripple as Break & { legatoSlides?: boolean }).legatoSlides, true);
  assert.equal(at(5, 1.25, 3).legato, 'slide');
  assert.equal(cripple.events.some(e => e.shift), false);
  const grace = cripple.events.filter(e => e.measure === 1 && e.beat === 1 && !e.pass);
  assert.deepEqual(grace.map(e => [e.fret, e.grace ?? false, e.legato ?? '']), [[2, true, ''], [5, false, 'slide']]);
});

test('Cripple Creek is exactly what Guitar Pro wrote: bar 4 ends with the pinch both times', () => {
  const end = (pass?: number) => cripple.events.filter(e => e.measure === 4 && e.pass === pass && e.beat === 4).map(e => e.string);
  assert.deepEqual(end(undefined), [5, 1]);
  assert.deepEqual(end(2), [5, 1]);
});

test('two strings picked together on the same note are not one recording doubled', () => {
  const n = (string: number, fret: number, midi: number) => ({ measure: 1, beat: 1, start: 0, duration: 1, string, fret, midi, note: '', sample: '' });
  const b: Break = { title: 't', tempo: 120, timeSignature: [4, 4], lengthBeats: 1, warnings: [], events: [n(5, 0, 67), n(1, 5, 67), n(2, 0, 59)] };
  const { voices } = scheduleBreak(b, 120);
  assert.deepEqual(voices.map(v => [v.string, v.at, v.pitch]), [[5, 0, []], [1, 0.008, [{ t: 0, cents: 6 }]], [2, 0, []]]);
});

// Guitar backing (test recordings): the Wagon Wheel guitar part repeats under the banjo lead at the lead's tempo.
const wwLead: Break = JSON.parse(readFileSync(new URL('./learn/breaks/wagon-wheel.json', import.meta.url), 'utf8'));
const wwGuitar: Break = JSON.parse(readFileSync(new URL('./learn/breaks/wagon-wheel-guitar.json', import.meta.url), 'utf8'));

test('the Wagon Wheel guitar backing is a clean standard-tuned guitar part', () => {
  assert.equal(wwGuitar.instrument, 'guitar');
  assert.deepEqual(checkBreak(wwGuitar), []);
  const first = wwGuitar.events[0];
  assert.deepEqual([first.string, first.fret, first.note], [6, 3, 'G2']); // the bass note of the opening G
});

test('backing repeats to fill the lead, plays at its tempo, and never lights the board', () => {
  const sec = 60 / 100, alone = scheduleBreak(wwLead, 100), both = scheduleBreak(wwLead, 100, wwGuitar);
  assert.deepEqual(both.cues, alone.cues);
  const gtr = both.voices.filter(v => v.kind === 'guitar');
  assert.equal(both.voices.length - gtr.length, alone.voices.length);
  // 68 beats of lead over a 32-beat part: two full passes, then the first 4 beats again.
  assert.equal(gtr.length, 2 * wwGuitar.events.length + wwGuitar.events.filter(e => e.start < 4).length);
  // The guitar's first beat lines up with the lead's first beat, and each pass starts 32 beats later.
  const beat1 = alone.cues.find(c => wwLead.events[c.i].start === 0 && !wwLead.events[c.i].grace)!.at;
  const bass = gtr.filter(v => v.midi === 43 && v.string === 6).map(v => v.at);
  assert.equal(bass[0], beat1);
  assert.ok(bass.some(t => Math.abs(t - (beat1 + 32 * sec)) < 1e-9));
});

test('Cripple Creek guitar backing comes from the same file and lines up bar for bar', () => {
  const gtr: Break = JSON.parse(readFileSync(new URL('./learn/breaks/cripple-creek-guitar.json', import.meta.url), 'utf8'));
  assert.equal(gtr.instrument, 'guitar');
  assert.deepEqual(checkBreak(gtr), []);
  assert.equal(gtr.lengthBeats, cripple.lengthBeats); // same repeats, so it plays once with no looping
  const both = scheduleBreak(cripple, 120, gtr), g = both.voices.filter(v => v.kind === 'guitar');
  assert.equal(g.length, gtr.events.length);
  // Silent through bars 1-4 (both passes); the first guitar note is the A part's opening G bass note.
  assert.equal(Math.min(...gtr.events.map(e => e.start)), 32);
});

