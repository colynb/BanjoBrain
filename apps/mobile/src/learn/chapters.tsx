// The seven Learn chapters. Lesson wording and examples are DRAFT, pending musical review (see DECISIONS.md).
// Ported from docs/design/prototypes/engaging-learn; chord frets were checked against the pitch model there.
import { Text, View } from 'react-native';
import { Btn } from './ui';
import { C, DEGC, NUMC, SEVC } from './theme';
import { CountLine, DChip, DChips, LearnedLabel, NotesLine, PosRow, Row, ScaleStrip, Seg } from './widgets';
import { BAR, downUp, play as playNote, seqCurrent, seqNext, startBacking, stopBacking, strumNotes, wait } from './audio';
import {
  AREAS, DIA, GMAJ, GSC, MAJOR, MAX_FRET, NUMW, PC, POS, STEPS, TUNING, alias, areaIdx, bassOf, cap, chordShape, chordState, listPick, nameAt, nudge, orList, ord,
  pitch, posShape, shapeMid, sharp, type Pos,
} from './music';
import { anyChordStep, buildStep, degDot, dot, findStep, flipStep, ghost, play, recipeStep, seqStep, taskTop, tgt, type LState, type Lesson, type Scr, type Step } from './steps';

export const CH = [
  { id: 'fundamentals', title: 'Fretboard Fundamentals', sub: 'What the frets on your banjo do', bg: C.forest, icon: 'keys' },
  { id: 'notes', title: 'Find Your Notes', sub: 'Name any note on any string', bg: C.navy, icon: 'pin' },
  { id: 'scales', title: 'Understanding Scales', sub: 'How notes fit together', bg: C.mustard, icon: 'steps' },
  { id: 'chords', title: 'Building Chords', sub: 'Build any chord, anywhere', bg: C.rust, icon: 'triad' },
  { id: 'minor', title: 'Minor Chords', sub: 'Move one note, change the mood', bg: C.rustd, icon: 'triad' },
  { id: 'seventh', title: 'Seventh Chords', sub: 'What D7 adds, and why it leads to G', bg: C.ink, icon: 'triad' },
  { id: 'diatonic', title: 'Chords From the Scale', sub: 'Seven chords that belong together', bg: C.forest, icon: 'steps' },
] as const;
export type ChapterId = (typeof CH)[number]['id'];

const mp = (s: number, f: number) => pitch(s, f).midi;
const strumList = (l: Pos[]) => l.map(([s, f]) => mp(s, f));
const GMAJ_V: Pos[] = [[3, 4], [2, 3], [1, 5]], GMIN_V: Pos[] = [[3, 3], [2, 3], [1, 5]];
export const D_MAJ: Pos[] = [[4, 0], [3, 2], [2, 3], [1, 4]], D7_FULL: Pos[] = [[4, 0], [3, 2], [2, 1], [1, 4]], D7_EASY: Pos[] = [[4, 0], [3, 2], [2, 1], [1, 0]],
  C_MAJ: Pos[] = [[4, 2], [3, 0], [2, 1], [1, 2]], G_OPEN: Pos[] = [[4, 0], [3, 0], [2, 0], [1, 0]], D_BARRE: Pos[] = [[4, 7], [3, 7], [2, 7], [1, 7]], D7_BARRE: Pos[] = [[4, 7], [3, 7], [2, 7], [1, 10]];
const d7 = (L: LState) => (L.no3 ? D7_EASY : D7_FULL);
const F_SHARP_MIN: Pos[] = [[3, 11], [2, 10], [1, 11]];
const diaDots = (c: (typeof DIA)[number]) => c.shape.map(([s, f], k) => degDot(s, f, sharp(c.t[k]), k));
const posIdx = (L: LState, i: number) => L.pos?.[i] ?? areaIdx(i, L.area || 'usual'), shapeOf = (L: LState, i: number) => posShape(POS[i][posIdx(L, i)]);
const posDots = (L: LState, i: number) => {
  const c = DIA[i], cur = posIdx(L, i);
  return [...POS[i].flatMap((p, k) => (k === cur ? [] : posShape(p).map(([s, f]) => ghost(s, f, DEGC[c.t.indexOf(pitch(s, f).name)])))),
    ...shapeOf(L, i).map(([s, f]) => { const k = c.t.indexOf(pitch(s, f).name); return degDot(s, f, sharp(c.t[k]), k); })];
};
const posRow = (L: LState, i: number, scr: Scr) => <PosRow items={POS[i].map(p => p.join('-'))} on={posIdx(L, i)} onPick={k => scr.x(`pos:${k}`)} />;
const letterStrip = (sel: number, label: string, scr: Scr) => <View><LearnedLabel text={label} />
  <ScaleStrip size="letters" style={{ marginBottom: 8 }} cells={GSC.map((n, i) => ({ name: sharp(n), sel: i === sel, onPress: () => scr.x(String(i)) }))} /></View>;

export const LESSONS: Record<string, Lesson> = {
  fundamentals: {
    state: 'fund', chapter: 'fundamentals', minutes: 5,
    why: 'Before you find chords, learn what your frets do. This short lesson links the banjo to piano keys.',
    outcomes: ['Name your four long strings', 'Know what moving up one fret does', 'Find a note by counting frets'],
    recap: [['Four long strings', 'Low to high they play D, G, B, D. The short 5th string starts at fret 5.'],
      ['One fret = one key', 'Each fret raises the note by exactly one piano key, black or white.'],
      ['E–F and B–C', 'No black key sits between them, so they\'re just one fret apart.']],
    bridge: 'Next you\'ll use “one fret = one key” to find any note on any string.',
    muted5: 'That\'s the short 5th string. It starts at fret 5, so we\'ll leave it for later.',
    steps: [
      {
        t: 'Meet your strings', head: 'Meet your four long strings', banjo: { text: 'Pluck your four long strings open, from the 4th to the 1st. Do they sound like D, G, B, D?', strum: true, replay: [[4, 0], [3, 0], [2, 0], [1, 0]] }, piano: true,
        why: 'The top line is string 1, the thinnest. Playing a string without pressing a fret is playing it “open”.',
        order: [4, 3, 2, 1],
        init(L) { L.s = null; },
        done(L) { return L.p >= 4; },
        marks(L) { const m = this.order.slice(0, L.p).map((s: number) => dot(s, 0, pitch(s, 0).name)); if (!this.done(L)) m.push(tgt(this.order[L.p], 0)); return m; },
        coach(L) {
          return this.done(L) ? ['good', 'Your long strings, low to high: D, G, B, D. Strings 4 and 1 are both D, one an octave higher.']
            : L.p === 0 ? ['todo', 'Tap the open 4th string: the bottom long line, right next to the dark nut.'] : ['todo', `${pitch(this.order[L.p - 1], 0).name}! Now the open ${ord(this.order[L.p])} string, one line up.`];
        },
        tap(L, s, f) {
          if (f === 0 && s === this.order[L.p]) { L.p++; return null; }
          if (this.done(L)) return null;
          if (f === 0) return `That's the open ${ord(s)} string (${pitch(s, 0).name}). Try the ${ord(this.order[L.p])} string.`;
          return `That's fret ${f}. For this step, tap right next to the nut, where it says “open”.`;
        },
      },
      {
        t: 'Strings and piano keys', head: 'Each string starts on a piano key', banjo: { text: 'Pluck your open 3rd string, then your open 2nd string. Hum each note right after you play it.', replay: [[3, 0], [2, 0]] }, piano: true,
        why: 'The piano shows the same note as the string you tap. Same pitch, two instruments.',
        targets: [[3, 0], [2, 0]],
        init(L) { L.s = 1; L.f = 0; },
        done(L) { return L.p >= 2; },
        marks(L) { return this.done(L) ? [] : [tgt(this.targets[L.p][0], 0)]; },
        coach(L) {
          return this.done(L) ? ['good', 'B! Every string is just a starting key on the piano. Try tapping piano keys too.']
            : L.p === 0 ? ['todo', 'Tap the open 3rd string and watch the piano.'] : ['todo', 'The piano jumped to G, the 3rd string\'s note. Now tap the open 2nd string.'];
        },
        tap(L, s, f) { const [ts, tf] = this.targets[L.p] || []; if (s === ts && f === tf) { L.p++; return null; } return this.done(L) ? null : `That's ${alias(pitch(s, f).name)}. Look for the pulsing circle on the ${ord(ts)} string.`; },
      },
      {
        t: 'One fret, one key', head: 'One fret = the next key', banjo: { text: 'On your 1st string, press each fret from 1 to 5 and pluck. Each note should step up evenly.', replay: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]] }, piano: true,
        why: 'Pressing a fret shortens the string, so the note gets higher: exactly one piano key per fret.',
        init(L) { L.s = 1; L.f = 0; },
        done(L) { return L.p >= 5; },
        marks(L) { return this.done(L) ? [] : [tgt(1, L.p + 1)]; },
        coach(L) { return this.done(L) ? ['good', 'Five frets, five piano keys. Black keys count too.'] : L.p === 0 ? ['todo', 'You\'re on open D. Each fret moves the piano one key right.'] : ['todo', `Fret ${L.p}: one key up.`]; },
        tap(L, s, f) {
          if (s === 1 && f === L.p + 1) { L.p++; return null; }
          if (this.done(L)) return null;
          return s !== 1 ? 'Stay on the 1st string (the top line) for this one.' : `That's fret ${f}. Go one fret at a time: fret ${L.p + 1} is next.`;
        },
      },
      {
        t: 'E–F and B–C', head: 'E–F and B–C are neighbors', banjo: { text: 'On your 1st string, play frets 2 and 3 (E to F), then 9 and 10 (B to C). Hear how close they are?', replay: [[1, 2], [1, 3], [1, 9], [1, 10]] }, piano: true,
        why: 'No black key sits between E and F, or B and C. So on the banjo they\'re just one fret apart.',
        targets: [[1, 2], [1, 3], [1, 9], [1, 10]],
        init(L) { L.s = 1; L.f = 0; },
        done(L) { return L.p >= 4; },
        scroll(L) { return this.done(L) ? null : this.targets[L.p][1]; },
        marks(L) { return this.done(L) ? [] : [tgt(1, this.targets[L.p][1])]; },
        coach(L) {
          const msgs = ['Find E on the 1st string: it\'s at fret 2.', 'E. Now tap F, the very next fret.', 'E to F: one fret, no black key between. Now find B, further up at fret 9.', 'B. And C is the very next fret…'];
          return this.done(L) ? ['good', 'B to C: one fret again. E–F and B–C are the only white keys with no black key between.'] : ['todo', msgs[L.p]];
        },
        tap(L, s, f) { const t = this.targets[L.p]; if (t && s === t[0] && f === t[1]) { L.p++; return null; } return this.done(L) ? null : `That's ${alias(pitch(s, f).name)}. Look for the pulsing circle on the 1st string.`; },
      },
      {
        t: 'Your turn', head: 'Your turn: find the note', banjo: { text: 'Without looking, find G on your 1st string and B on your 3rd. Count up from the open note.', replay: [[1, 5], [3, 4]] }, piano: true,
        why: 'Count up from the open string, one fret per piano key. Watch the piano to see where you land.',
        prompts: [{ s: 1, note: 'G', f: 5 }, { s: 3, note: 'B', f: 4 }],
        init(L) { L.s = 1; L.f = 0; },
        top(L) { return taskTop(L, this.prompts); },
        done(L) { return L.p >= 2; },
        hintFret(L) { return this.prompts[L.p]?.f; },
        marks(L) { const q = this.prompts[L.p]; return q && L.hint ? [tgt(q.s, q.f)] : []; },
        coach(L) {
          const q = this.prompts[L.p];
          return this.done(L) ? ['good', 'You found notes just by counting frets. That\'s the skill the next chapter builds on.']
            : L.p === 0 ? ['todo', `Count up from the open ${pitch(q.s, 0).name}, one fret per key.`, true] : ['todo', `Yes, that's G. Now count up from the open ${pitch(q.s, 0).name}.`, true];
        },
        tap(L, s, f) {
          const q = this.prompts[L.p]; if (!q) return null; const n = pitch(s, f).name;
          if (s === q.s && n === q.note) { L.p++; L.hint = false; return null; }
          if (s !== q.s) return `That's on the ${ord(s)} string. Look for the ${ord(q.s)} string${q.s === 1 ? ' (top line)' : ''}.`;
          const d = (f < 12 ? q.f : q.f + 12) - f; return `That's ${alias(n)}. ${q.note} is ${Math.abs(d)} fret${Math.abs(d) > 1 ? 's' : ''} ${d > 0 ? 'higher' : 'lower'}.`;
        },
      },
    ],
  },

  notes: {
    state: 'fyn', chapter: 'notes', minutes: 6, use5: true, explore: 'notesX', exploreSub: 'Pick any note and see everywhere it lives',
    why: 'Chords are made of notes, so first find any note on any string. Count frets like piano keys.',
    outcomes: ['Walk the letters A to G up a string', 'Use sharp and flat names', 'Find the same note on different strings'],
    recap: [['Letters A–G, then repeat', 'Most letters are two frets apart. E–F and B–C are just one.'],
      ['One fret, two names', 'A♯ and B♭ are the same fret. Sharp going up, flat coming down.'],
      ['Notes repeat', 'The same note lives on several strings. Pick the one closest to your hand.']],
    bridge: 'Next you\'ll line notes up into a scale: the recipe every chord is made from.',
    steps: [
      seqStep({
        t: 'Letters up a string', head: 'Walk the letters up a string', banjo: { text: 'On your 3rd string, play frets 0, 2, 4, 5, 7, 9, 10 and 12. Say each letter out loud as you play it: G, A, B, C, D, E, F, G.', replay: [[3, 0], [3, 2], [3, 4], [3, 5], [3, 7], [3, 9], [3, 10], [3, 12]] }, piano: true, pianoS: 3, keep: true,
        why: 'Music uses the letters A to G, then starts over. Most are two frets apart, with a black key between.',
        targets: [[3, 0, 'G. Next letter: A. Skip the black key, two frets up.'], [3, 2, 'A. Next: B, two more frets.'], [3, 4, 'B. Next: C. B to C has no black key, so it\'s just one fret.'], [3, 5, 'C. Next: D, two frets.'], [3, 7, 'D. Next: E.'], [3, 9, 'E. Next: F, just one fret (no black key between E and F).'], [3, 10, 'F. Last one: G again, two frets up.'], [3, 12, '']],
        first: 'Start on the open 3rd string: that\'s G.',
        doneMsg: 'G A B C D E F G: you walked the letters up a whole octave, back to G at fret 12.',
      }),
      seqStep({
        t: 'Sharps and flats', head: 'One fret, two names', banjo: { text: 'On your 3rd string, play frets 2, 3, 4 and say “A, A sharp, B”. Then come back down: “B, B flat, A”.', replay: [[3, 2], [3, 3], [3, 4], [3, 4], [3, 3], [3, 2]] }, piano: true, pianoS: 3, keep: true,
        why: 'The fret between two letters has two names: A♯ (A sharp) going up, B♭ (B flat) coming down.',
        targets: [[3, 2, 'A. Now tap the very next fret, the black key.'], [3, 3, 'That\'s A♯, also called B♭. Now tap B, one more fret.'], [3, 4, '']],
        first: 'Tap A on the 3rd string, at fret 2.',
        dot: (s: number, f: number) => dot(s, f, f === 3 ? 'A♯' : nameAt(s, f)),
        doneMsg: 'A, A♯/B♭, B. Every black key works like this: one fret, two names.',
      }),
      seqStep({
        t: 'Same note, new string', head: 'Notes repeat across strings', banjo: { text: 'Play your open 3rd string, then your 4th string at fret 5. They should match. If not, it\'s a handy tuning check.', replay: [[3, 0], [4, 5]] }, piano: true, keep: true,
        why: 'The same note lives on more than one string. That gives you choices about where to play it.',
        targets: [[3, 0, 'G. Now the 4th string at fret 5: listen.'], [4, 5, 'The same G! Two strings, one pitch. Now the 1st string, fret 5.'], [1, 5, 'G again, an octave higher. Last: the short 5th string. It starts at fret 5.'], [5, 5, '']],
        first: 'Tap the open 3rd string: G.',
        doneMsg: 'The short 5th string is tuned to that high G too. Four ways to play G in one small area.',
      }),
      {
        t: 'Find every A', head: 'Find A on every long string', banjo: { text: 'Play your four As from low to high: 4th string fret 7, 3rd string fret 2, then 2nd string fret 10 and 1st string fret 7.', replay: [[4, 7], [3, 2], [2, 10], [1, 7]] }, piano: true,
        why: 'Count up from each open string: D, G, B and D. Where does A fall on each one?',
        pos: { 1: 7, 2: 10, 3: 2, 4: 7 },
        init(L) { L.s = null; L.f = null; L.got = []; },
        done(L) { return L.got.length >= 4; },
        marks(L) { const m = L.got.map(([s, f]: Pos) => dot(s, f, 'A')); if (L.hint) [1, 2, 3, 4].filter(s => !L.got.some((g: Pos) => g[0] === s)).forEach(s => m.push(tgt(s, this.pos[s]))); return m; },
        hintFret(L) { const s = [4, 3, 2, 1].find(s => !L.got.some((g: Pos) => g[0] === s)); return s ? this.pos[s] : null; },
        coach(L) {
          if (this.done(L)) return ['good', 'Four As: two low ones (strings 3 and 4) and two an octave higher (strings 1 and 2).'];
          const n = L.got.length; return ['todo', n ? `A on the ${ord(L.got[n - 1][0])} string. ${4 - n} string${4 - n > 1 ? 's' : ''} to go.` : 'Find an A on each of the four long strings.', true];
        },
        tap(L, s, f) {
          if (s === 5) return 'The 5th string has an A too (fret 7). For this step, find one on each long string.';
          if (pitch(s, f).name !== 'A') return nudge(s, f, 'A');
          if (L.got.some((g: Pos) => g[0] === s)) return `You already found A on the ${ord(s)} string. Try another one.`;
          L.got.push([s, f]); L.hint = false; return null;
        },
      },
      findStep({
        t: 'Your turn', head: 'Your turn: find three notes', tasks: true, banjo: { text: 'Pick any note and find it on all four long strings. Say its name each time.', replay: null }, keep: true,
        why: 'Start from the open note and count frets up. Remember E–F and B–C are one fret apart.',
        prompts: [{ s: 2, note: 'C', f: 1 }, { s: 4, note: 'F', f: 3 }, { s: 1, note: 'E', f: 2 }],
        doneMsg: 'C, F and E, found by counting from the open strings. Next: notes in order make a scale.',
      }),
    ],
  },

  scales: {
    state: 'scl', chapter: 'scales', minutes: 6, explore: 'scalesX', exploreSub: 'Pick a starting note and build any major scale',
    why: 'Chords are built from scales: notes picked with a pattern of steps. Learn the pattern and you can build a scale, then a chord, from any note.',
    outcomes: ['Hear what a scale keeps and skips', 'Tell a half step from a whole step', 'Build a major scale from its recipe', 'Number the notes of a scale'],
    recap: [['What a scale is', 'A set of notes picked from the 12, in order. Major keeps 7.'],
      ['Half and whole steps', 'A half step is one fret. A whole step is two.'],
      ['W–W–H–W–W–W–H', 'The major scale recipe. Start it on any note.'],
      ['Numbers 1 to 7', 'Each scale note gets a number, counting from the root.']],
    bridge: 'Next you\'ll take notes 1, 3 and 5 from a scale and turn them into a chord.',
    muted5: 'That\'s the short 5th string. We\'ll keep this scale on the 3rd string.',
    steps: [
      {
        t: 'What\'s a scale?', head: 'What\'s a scale?', piano: true, pianoS: 3, hl: () => 3,
        banjo: { text: 'On your 3rd string, play every fret from open to 12. Then only 0, 2, 4, 5, 7, 9, 11 and 12. Sound familiar?', replay: [[3, 0], [3, 2], [3, 4], [3, 5], [3, 7], [3, 9], [3, 11], [3, 12]] },
        why: 'Your 3rd string climbs from G to the next G through all 12 notes. A scale keeps some and skips the rest. Play both and listen.',
        init(L) { L.s = null; L.f = null; L.heard = []; L.view = null; },
        done(L) { return L.heard.length >= 2; },
        marks(L) {
          const all = [...Array(13).keys()];
          if (L.view === 'maj') return [...all.filter(f => !GMAJ.includes(f)).map(f => ghost(3, f, C.navy)), ...GMAJ.map((f, k) => dot(3, f, nameAt(3, f), k % 7 === 0 ? C.rust : C.forest))];
          if (L.view === 'all') return all.map(f => dot(3, f, nameAt(3, f), f % 12 === 0 ? C.rust : C.navy));
          return [];
        },
        extra(L, scr) { return <Row>{play(scr, 'all', 'All 12 notes')}{play(scr, 'maj', 'G major scale')}</Row>; },
        async x(L, v, scr) {
          L.view = v; scr.update();
          const ok = await scr.seq((v === 'all' ? [...Array(13).keys()] : GMAJ).map(f => [3, f] as Pos), 380);
          if (ok && !L.heard.includes(v)) { L.heard.push(v); scr.update(); }
        },
        coach(L) {
          if (L.heard.length >= 2) return ['good', 'G to G, from your open 3rd string: the <b>G major scale</b>. It keeps 7 of the 12 notes, which gives it the do-re-mi sound. Which 7 follows a pattern of steps. That\'s next.'];
          return ['none', ''];
        },
        nameIt: () => ({ info: true, go: 'scaletypes', goLabel: 'Hear and compare these scales', more: 'scalenames', moreLabel: 'Scale names, and what bluegrass uses', body: 'Major is one type of scale. Minor, pentatonic and blues are others: same 12 notes, different moods.' }),
        tap() { return null; },
      },
      seqStep({
        t: 'Half and whole steps', head: 'Half steps and whole steps', banjo: { text: 'On your 3rd string, play open then fret 2 (G to A, a whole step). Then frets 4 and 5 (B to C, a half step).', replay: [[3, 0], [3, 2], [3, 4], [3, 5]] }, piano: true, pianoS: 3, hl: () => 3, keep: true,
        why: 'The G major notes weren\'t evenly spaced. The two gap sizes have names: a whole step is two frets, and a half step is one fret, the very next piano key.',
        targets: [[3, 0, 'G. Now go up a whole step: skip a fret.'], [3, 2, 'A. G to A is a whole step, two frets. Now tap B, at fret 4.'], [3, 4, 'B. Now go up a half step: the very next fret.'], [3, 5, '']],
        first: 'Tap the open 3rd string: G.',
        doneMsg: 'B to C is a half step: one fret. G to A is a whole step: two half steps.',
      }),
      recipeStep({
        t: 'The recipe', head: 'The major scale recipe', banjo: { text: 'Play G major on your 3rd string: frets 0, 2, 4, 5, 7, 9, 11, 12. Say “whole, whole, half…” as you go.', replay: [[3, 0], [3, 2], [3, 4], [3, 5], [3, 7], [3, 9], [3, 11], [3, 12]] }, string: 3, start: 0, showTarget: true,
        why: 'Every major scale uses the same steps: whole, whole, half, whole, whole, whole, half. Build G major on the 3rd string.',
        doneMsg: 'G A B C D E F♯ G: that\'s G major. See the F♯? From E, the recipe needs a whole step, and F is only a half step away.',
      }),
      seqStep({
        t: 'Number the notes', head: 'Give each note a number', banjo: { text: 'On your 3rd string, play just notes 1, 3 and 5: frets 0, 4 and 7. Say the numbers as you play them.', replay: [[3, 0], [3, 4], [3, 7]] }, piano: true, pianoS: 3, hl: () => 3,
        why: 'Scale notes are numbered 1 to 7 from the root (here, G). The 8th note is G an <b>octave</b> higher, so it\'s 1 again.',
        more: () => GMAJ.map((f, i) => dot(3, f, String(i % 7 + 1), i % 7 === 0 ? C.rust : C.forest)),
        targets: [[3, 0, 'Now note 3. Count up: 1 is G, 2 is A, 3 is…'], [3, 4, 'B. Now note 5.'], [3, 7, '']],
        first: 'Tap note 1, the root: G.',
        wrong: (L: LState, s: number, f: number) => { const i = GMAJ.indexOf(f); return s === 3 && i >= 0 ? `That's note ${i % 7 + 1} (${nameAt(3, f)}). Look for the pulsing circle.` : `That's ${alias(pitch(s, f).name)}, not in this scale. Stay on the green dots.`; },
        doneMsg: 'Notes 1, 3 and 5 are G, B and D. Hold on to those numbers: they\'re about to become a chord.',
      }),
      recipeStep({
        t: 'Your turn', head: 'Your turn: build D major', banjo: { text: 'Play D major on your 4th string: frets 0, 2, 4, 5, 7, 9, 11, 12. Then G major on your 3rd string, same frets.', replay: [[4, 0], [4, 2], [4, 4], [4, 5], [4, 7], [4, 9], [4, 11], [4, 12]] }, string: 4, start: 0, showTarget: false,
        why: 'Your 4th string starts on D, not G. Follow the same recipe from the open 4th string, W–W–H–W–W–W–H, and see what you get.',
        doneMsg: 'D E F♯ G A B C♯ D: D major. Same recipe, same frets. Only the starting note changed.',
      }),
    ],
  },

  chords: {
    state: 'chd', chapter: 'chords', minutes: 8, explore: 'chordsX', exploreSub: 'Build any major chord and learn its shape',
    why: 'A chord is a few notes played together. A major chord takes notes 1, 3 and 5 from its scale, and you can find them anywhere on the neck.',
    outcomes: ['Pick the 1, 3 and 5 of a major chord', 'Find a chord note on every string', 'Build chords that fit your hand'],
    recap: [['1, 3 and 5, together', 'A major chord is notes 1, 3 and 5 of its scale, played at the same time.'],
      ['Three strings, one chord', 'Put 1, 3 and 5 on three strings. A fourth string is optional and doubles one of them.'],
      ['Shapes are choices', 'Any mix of 1, 3 and 5 is the chord. Players pick shapes by sound and fit, so the same few shapes show up everywhere.'],
      ['Three shapes up the neck', 'Banjo players name chords by shape: F shape, D shape and barre. G climbs the neck through them: open, F shape at 5, D shape at 9, barre at 12.']],
    bridge: 'Move one note of a major chord down a fret and the whole mood changes.',
    muted5: 'That\'s the short 5th string. It stays muted while we build chords on the long strings.',
    steps: [
      {
        t: 'Pick 1, 3 and 5', head: 'A chord is 1, 3 and 5 together', banjo: { text: 'Play G, B and D on your banjo, anywhere you like, one after another. Hear how they belong together?', strum: true, replay: [[3, 0], [2, 0], [1, 0]] }, noSel: true,
        why: 'A major chord uses notes 1, 3 and 5 of its scale. Pick them from G major.',
        order: [0, 2, 4],
        init(L) { L.s = null; L.f = null; },
        done(L) { return L.p >= 3; },
        marks(L) {
          const m: ReturnType<typeof dot>[] = [];
          this.order.slice(0, L.p).forEach((i: number, k: number) => { const n = MAJOR.G[i]; for (let s = 1; s <= 4; s++) for (let f = 0; f <= MAX_FRET; f++) if (pitch(s, f).name === n) m.push(degDot(s, f, ['1', '3', '5'][k], k)); });
          return m;
        },
        top(L, scr) {
          return <View><LearnedLabel text="G major scale · from the last chapter" />
            <ScaleStrip style={{ marginBottom: 12 }} cells={MAJOR.G.map((n, i) => { const k = this.order.indexOf(i), got = k >= 0 && k < L.p; return { name: sharp(n), num: String(i + 1), lit: got ? (k as 0 | 1 | 2) : undefined, onPress: () => scr.x(String(i)) }; })} /></View>;
        },
        x(L, v, scr) {
          const i = +v; if (L.p >= 3) return;
          const want = this.order[L.p], pos = ({ 0: [3, 0], 1: [3, 2], 2: [2, 0], 3: [3, 5], 4: [1, 0], 5: [3, 9], 6: [3, 11] } as Record<number, Pos>)[i];
          void playNote('banjo', mp(...pos));
          if (i === want) { L.p++; L.msg = null; if (L.p >= 3) setTimeout(() => scr.strum([[3, 0], [2, 0], [1, 0]]), 500); }
          else L.msg = `${sharp(MAJOR.G[i])} is note ${i + 1}. Look for note ${['1', '3', '5'][L.p]}.`;
          scr.update();
        },
        caption(L) { return ['Pick a note above to see everywhere it lives on the neck.', 'Every <b>G</b> (the 1) on the neck is lit up.', 'Every <b>G</b> (1) and <b>B</b> (3) is lit up.', 'Every <b>G</b>, <b>B</b> and <b>D</b>: all the notes of a G chord.'][Math.min(L.p, 3)]; },
        coach(L) {
          const m = ['Tap note 1 in the scale above.', 'G is note 1, the root. Now tap note 3.', 'B is note 3. Now tap note 5.'];
          return L.p >= 3 ? ['good', 'G, B and D: notes 1, 3 and 5. Together they make a G chord. Next, pick one on each string.'] : ['todo', m[L.p]];
        },
        tap(L, s, f) { const n = pitch(s, f).name; return ['G', 'B', 'D'].includes(n) ? `${n}: that's in the G chord.` : `That's ${alias(n)}. Pick 1, 3 and 5 from the scale above.`; },
      },
      buildStep({
        t: 'Build a G chord', head: 'Build your own G chord', root: 'G', explainThree: true, banjo: { text: 'Strum your chord, then tap Play your chord to compare. If a finger stretches, try a closer note on that string.', strum: true, replay: (L: LState) => listPick(L.pick) },
        why: 'Find G, B and D on three long strings, wherever your fingers can press them all at once. A fourth is optional. Then tap them here.',
        first: 'Tap the notes you found, one per string.',
        doneMsg: (L: LState, c: ReturnType<typeof chordState>, names: string[], d: number) => (c.open.length === 4 ? 'All four strings open: that\'s open G! Your banjo is tuned to a G chord.' : `That's G major, your way.${d >= 0 ? ` ${names[d]} is played twice, since four strings share three notes.` : ''}`),
      }),
      buildStep({
        t: 'Find another G', head: 'Find another way to play G', root: 'G', allFretted: true, banjo: { text: 'Play your new G chord, then your first one. Same three notes, different places, slightly different sound.', strum: true, replay: (L: LState) => listPick(L.pick) },
        why: 'Now find another G with every note fretted (no open strings). Then tap it here.',
        first: 'Tap your new G chord, one note per string. No open strings this time.',
        nameIt(L: LState) {
          const c = chordState(L.pick || {}, 'G'), sh = chordShape(L.pick || {}, c), fr = c.good.map(s => L.pick![s]!), lo = Math.min(...fr), hi = Math.max(...fr), where = lo === hi ? `at fret ${lo}` : `around frets ${lo}–${hi}`;
          return {
            info: true, more: 'shapes',
            body: sh ? `You built a G using the <b>${sh}</b>, ${where}. Banjo players name chords by hand shape and neck position.`
              : 'This G isn\'t one of the three common shapes, and that\'s fine: it\'s still G major. Most players lean on the <b>F shape</b>, <b>D shape</b> and <b>barre</b>.',
          };
        },
        doneMsg: () => 'Another G chord, and both are right: any mix of 1, 3 and 5 is G major.', noThree: true,
      }),
      buildStep({
        t: 'Build C major', head: 'Build a C chord', root: 'C', banjo: { text: 'Strum your C chord, then switch to your G chord and back.', strum: true, replay: (L: LState) => listPick(L.pick) },
        why: 'Read 1, 3 and 5 off the C major scale: C, E and G. Find a C on your banjo, then tap it here.',
        first: 'Tap the C, E or G you found on each string.',
        doneMsg: (L: LState, c: unknown, names: string[], d: number) => `C major, your way.${d >= 0 ? ` ${names[d]} shows up twice: with four strings and three notes, one repeats. Which one you double changes the sound a little, so let your ear decide.` : ''}`,
      }),
      buildStep({
        t: 'Build D major', head: 'Build a D chord', root: 'D', banjo: { text: 'Strum your D chord, then switch between your G, C and D. Which ones are easiest to move between?', strum: true, replay: (L: LState) => listPick(L.pick) },
        why: 'D major\'s 1, 3 and 5 are D, F♯ and A. Find a D on your banjo, then tap it here.',
        first: 'Tap the D, F♯ or A you found on each string.',
        doneMsg: () => 'D major, built from scratch. Chord charts work the same way: 1, 3 and 5, in spots that fit a hand.',
      }),
      anyChordStep(),
    ],
  },

  minor: {
    state: 'min', chapter: 'minor', minutes: 6, explore: 'minorX', exploreSub: 'Build any major chord, then turn it minor',
    why: 'Minor chords sound darker. Move one note of a major chord down a fret and you have a minor chord.',
    outcomes: ['Hear the difference between major and minor', 'Turn a major chord into minor by moving one finger', 'Build E minor, A minor and B minor'],
    recap: [['Lower the 3', 'Move the 3 of a major chord down one fret and it becomes minor: 1, ♭3, 5.'],
      ['1 and 5 stay put', 'Only one note changes. The root and the 5 are the same in major and minor.'],
      ['Count from the chord\'s own root', 'The ♭3 of E minor comes from E major\'s 3 (G♯ → G), not from G. Each chord uses its own scale.']],
    bridge: 'Add one note to a major chord and it starts to pull. Next: D7, the chord that leads to G.',
    muted5: 'That\'s the short 5th string. It stays muted while we build chords on the long strings.',
    steps: [
      {
        t: 'Lower the 3', head: 'One fret changes the mood', noSel: true,
        banjo: { text: 'Play G major: 3rd string fret 4, 2nd fret 3, 1st fret 5, 4th muted. Strum, then slide your 3rd-string finger to fret 3 and strum again.', strum: true, replay: GMIN_V },
        why: 'Here\'s G major: G, B and D. B is the 3. Move it down one fret and listen.',
        init(L) { L.s = null; L.f = null; L.low = false; L.alt = false; },
        done(L) { return L.low; },
        marks(L) { const mn = L.low && !L.alt; return [degDot(1, 5, '1', 0), mn ? degDot(3, 3, '♭3', 1) : degDot(3, 4, '3', 1), degDot(2, 3, '5', 2), ...(L.low ? [ghost(3, mn ? 4 : 3, DEGC[1])] : [])]; },
        hintFret: () => 3, scroll: () => 4,
        extra(L, scr) { return <Row>{play(scr, 'maj', 'G major')}{play(scr, 'min', 'G minor', !L.low)}</Row>; },
        x(L, v, scr) { if (L.low) { L.alt = v === 'maj'; scr.update(); } scr.strum(v === 'maj' ? GMAJ_V : GMIN_V); },
        coach(L) { return L.low ? ['good', 'Hear it? Lowering B to B♭ made the chord darker. Tap G major and G minor to compare.'] : ['todo', 'Find the 3 (B) on the 3rd string, then tap the fret just below it.', true]; },
        tap(L, s, f) {
          if (s === 3 && f === 3) { L.low = true; L.alt = false; return null; }
          if (s === 3 && f === 4) { if (L.low) { L.alt = true; return null; } return 'That\'s B, the 3 itself. Tap one fret lower.'; }
          return `That's ${alias(pitch(s, f).name)}. The 3 is B, on the 3rd string at fret 4. Tap the fret just below it.`;
        },
        onDone(L, scr) { setTimeout(() => scr.strum(GMIN_V), 350); },
        nameIt: () => '<b>Musicians call this a minor chord.</b> Its recipe is <b>1, ♭3, 5</b>: the ♭ (flat) means the 3 drops one fret.',
      },
      flipStep('E', {
        once: true, strip: true, t: 'E major and E minor', head: 'E major, E minor, and up the neck',
        spots: [[[2, 1, 0, 2], 'F shape'], [[6, 4, 5, 6], 'D shape'], [[9, 9, 9, 9], 'barre shape'], [[14, 13, 12, 14], 'F shape']],
        why: 'Build E major first: E, G♯ and B. Then make the one change that turns it minor, and repeat up the neck.',
        banjo: 'Strum E major, then move one finger for E minor. Do the same in each spot you found, from the nut to fret 14.',
        flipMsg: (L: LState) => `E minor: E, G and B. Only the G♯ moved, down to G.${L.pick?.[3] === 0 || L.pick?.[2] === 0 ? ' Open G and B strings already belong to E minor, so it\'s easy to play.' : ''} Tap E major and E minor to compare.`,
        doneMsg: () => 'Four spots: F shape near the nut, D shape around 5, barre at 9, F shape at 12. Each time, E minor drops the 3 one fret. Tap a position to compare.',
      }),
      flipStep('A', {
        once: true, strip: true, t: 'A major and A minor', head: 'A major, A minor, and up the neck',
        spots: [[[2, 2, 2, 2], 'barre shape'], [[7, 6, 5, 7], 'F shape'], [[11, 9, 10, 11], 'D shape'], [[14, 14, 14, 14], 'barre shape']],
        why: 'Build A major first: A, C♯ and E. Then make the one change that turns it minor, and repeat up the neck.',
        banjo: 'Strum A major, then move one finger for A minor. Do the same in each spot, from fret 2 to 14. Then switch between A minor and E minor.',
        flipMsg: () => 'A minor: A, C and E, no sharps or flats. Only the C♯ moved, down to C. Tap A major and A minor to compare.',
        doneMsg: () => 'Four spots: barre at 2, F shape around 6, D shape around 10, barre at 14. Each time, A minor drops the 3 one fret. Tap a position to compare.',
      }),
      flipStep('B', {
        once: true, strip: true, t: 'B major and B minor', head: 'B major, B minor, and up the neck',
        spots: [[[4, 4, 0, 1], 'open-string shape'], [[4, 4, 4, 4], 'barre shape'], [[9, 8, 7, 9], 'F shape'], [[13, 11, 12, 13], 'D shape']],
        why: 'Build B major first: B, D♯ and F♯. Then make the one change that turns it minor, and repeat up the neck.',
        banjo: 'Strum B major, then move one finger for B minor. Do the same in each spot. Then play G, Em, Am and Bm in a row: they belong together, as you\'ll see later.',
        flipMsg: () => 'B minor: B, D and F♯. Only the D♯ moved, down one fret to D. Tap B major and B minor to compare.',
        doneMsg: () => 'Four spots: open shape near the nut, barre at 4, F shape around 8, D shape around 12. Each time, B minor drops the 3 one fret. Notice: Em, Am and Bm only use notes from G major.',
      }),
      flipStep('D'),
    ],
  },

  seventh: {
    state: 'sev', chapter: 'seventh', minutes: 6, explore: 'seventhX', exploreSub: 'Build any major chord, then make it a 7',
    songs: { label: 'Common songs using 7th chords', list: [{ info: 'blackberry', title: 'Blackberry Blossom', sub: 'B7 leading to Em, in the key of G' }] },
    why: 'D and D7 both lead to G. D7 adds a pull toward G, and from C it\'s one finger away.',
    outcomes: ['Hear what the ♭7 adds to a chord', 'Play the two-finger D7 and switch to it from C', 'Turn any barre chord into a 7th chord'],
    recap: [['Add the ♭7', 'D7 is D major plus C: 1, 3, 5, ♭7. In C → D7 → G, the C slides down to B and the chord lands on G.'],
      ['The two-finger D7', '0-2-1-0 leaves out the F♯ (the 3): no stretch, and it still resolves to G. The C is what makes it D7.'],
      ['Pivot on the C', 'From C to D7, your 2nd-string finger stays on fret 1. Only one new finger goes down.'],
      ['Barre plus pinky', 'On any barre chord, a pinky three frets up on the 4th or 1st string makes it a 7th chord.']],
    bridge: 'Next: why G, C and D7 fit together, using the G major scale you already know.',
    muted5: 'That\'s the short 5th string. It stays muted while we work on chords.',
    steps: [
      {
        t: 'Add the ♭7', head: 'One note adds a pull', noSel: true,
        banjo: { text: 'Strum D. Then play D7 without the F♯: 3rd string fret 2, 2nd string fret 1, 4th and 1st open. No stretch, still D7. Then try G after it.', strum: true, replay: D7_EASY },
        why: 'Here\'s a D chord: D, F♯ and A, with D on two strings. Move the 2nd-string D down two frets and listen.',
        init(L) { Object.assign(L, { s: null, f: null, low: false, alt: false, res: false, cv: false, no3: false }); },
        done: (L: LState) => L.low,
        marks(L) {
          if (L.cv) return [degDot(4, 2, '3', 1), degDot(3, 0, '5', 2), degDot(2, 1, '1', 0), degDot(1, 2, '3', 1)];
          if (L.res) return [degDot(4, 0, '5', 2), degDot(3, 0, '1', 0), degDot(2, 0, '3', 1), degDot(1, 0, '5', 2), ...(L.via === 'd7' ? [ghost(2, 1, SEVC)] : [])];
          const sev = L.low && !L.alt;
          return [degDot(4, 0, '1', 0), degDot(3, 2, '5', 2), sev ? dot(2, 1, '♭7', SEVC) : degDot(2, 3, '1', 0),
            ...(sev && L.no3 ? [ghost(1, 4, DEGC[1]), degDot(1, 0, '1', 0)] : [degDot(1, 4, '3', 1)]),
            ...(L.low ? [sev ? ghost(2, 3, DEGC[0]) : ghost(2, 1, SEVC)] : [])];
        },
        hintFret: () => 1, scroll: () => 0,
        extra(L, scr) { return <><Row>{play(scr, 'maj', 'D')}{play(scr, 'sev', 'D7', !L.low)}</Row><Row style={{ marginTop: 8 }}>{play(scr, 'resd', 'C → D → G', !L.low)}{play(scr, 'res', 'C → D7 → G', !L.low)}</Row></>; },
        async x(L, v, scr) {
          if (v === 'res' || v === 'resd') {
            if (!L.low) return;
            const plain = v === 'resd'; L.res = false; L.alt = false; L.cv = true; L.via = null; scr.update(); const t = seqNext(); downUp(strumList(C_MAJ)); await wait(BAR); if (t !== seqCurrent()) return;
            L.cv = false; L.alt = plain; scr.update(); downUp(strumList(plain ? D_MAJ : d7(L))); await wait(BAR); if (t !== seqCurrent()) return;
            L.res = true; L.via = plain ? 'd' : 'd7'; scr.update(); return downUp(strumList(G_OPEN));
          }
          if (L.low) { L.res = false; L.cv = false; L.alt = v === 'maj'; scr.update(); }
          scr.strum(v === 'maj' ? D_MAJ : d7(L));
        },
        coach(L) {
          return L.res && L.via === 'd' ? ['good', 'That\'s C → D → G. It lands gently. Now tap C → D7 → G: the C note adds the lean that makes G feel like home.']
            : L.res && L.no3 ? ['good', 'Without the F♯, it lands even more cleanly: only the C (down to B) and the A (down to G) move. That\'s the usual D7, 0-2-1-0. Tap fret 4 on the 1st string to bring the F♯ back.']
              : L.res ? ['good', 'That\'s <b>resolving</b>: D7\'s C steps down one fret to B, and the chord lands on G. Try it again with the F♯ off.']
                : L.low && L.no3 ? ['good', 'The F♯ is off, so the 1st string rings open D. Still D7: the C makes it one. Tap C → D7 → G, then tap the F♯ spot to bring it back.']
                  : L.low ? ['good', 'Hear the lean? Adding C makes the chord want to move to G. The F♯ is optional: tap it (1st string, fret 4) to turn it off and on. Then compare C → D → G with C → D7 → G.']
                    : ['todo', 'The 2nd string has a second D at fret 3. Move it down two frets.', true];
        },
        tap(L, s, f) {
          L.res = false; L.cv = false;
          if (s === 1 && f === 4 && L.low) { L.no3 = !L.no3; L.alt = false; return null; }
          if (s === 2 && f === 1) { L.low = true; L.alt = false; return null; }
          if (s === 2 && f === 3) { if (L.low) { L.alt = true; return null; } return 'That\'s the extra D. Move it down two frets.'; }
          if (s === 2 && f === 2) return 'That\'s C♯, the 7th note of D major\'s scale. D7 uses the note one fret lower.';
          return `That's ${alias(pitch(s, f).name)}. Move the 2nd string's D (fret 3) down two frets.`;
        },
        onDone(L, scr) { setTimeout(() => scr.strum(D7_FULL), 350); },
        nameIt: () => '<b>Musicians call this a seventh chord</b>, written D7. Its recipe is <b>1, 3, 5, ♭7</b>: C sits one fret below D major\'s 7th note, C♯.',
      },
      {
        t: 'C to D7', head: 'C to D7 is one finger', noSel: true,
        banjo: { text: 'Switch between C and D7 a few times. Keep your 2nd-string finger down and let the others move.', strum: true, replay: D7_EASY },
        why: 'Here\'s the C chord. Watch the 2nd string: C and D7 both have C there, at fret 1.',
        init(L) { L.s = null; L.f = null; L.moved = false; L.alt = false; },
        done: (L: LState) => L.moved,
        marks(L) {
          const pv = dot(2, 1, 'C', C.rust);
          if (!L.moved) return [dot(4, 2, 'E'), dot(3, 0, 'G'), pv, dot(1, 2, 'E'), tgt(3, 2)];
          if (L.alt) return [dot(4, 2, 'E'), dot(3, 0, 'G'), pv, dot(1, 2, 'E'), ghost(3, 2, C.navy)];
          return [dot(4, 0, 'D'), dot(3, 2, 'A'), pv, dot(1, 0, 'D'), ghost(4, 2, C.navy), ghost(1, 2, C.navy)];
        },
        extra(L, scr) { return <Row>{play(scr, 'c', 'C')}{play(scr, 'd7', 'D7', !L.moved)}</Row>; },
        x(L, v, scr) { if (L.moved) { L.alt = v === 'c'; scr.update(); } scr.strum(v === 'c' ? C_MAJ : D7_EASY); },
        coach(L) {
          return L.moved ? ['good', 'One new finger, and the C stays put. Before a G, D7 is easier to reach than D, and adds the pull.']
            : ['todo', 'Keep the 2nd-string finger on fret 1 (the red dot). Lift the others and put one finger on the 3rd string at fret 2.'];
        },
        tap(L, s, f) {
          if (s === 3 && f === 2) { L.moved = true; L.alt = false; return null; }
          if (L.moved && f === 2 && (s === 4 || s === 1)) { L.alt = true; return null; }
          if (s === 2 && f === 1) return 'That\'s the C. It stays down in both chords.';
          return `That's ${alias(pitch(s, f).name)}. The new finger goes on the 3rd string at fret 2.`;
        },
        onDone(L, scr) { setTimeout(() => scr.strum(D7_EASY), 350); },
      },
      {
        t: 'Full D7 up the neck', head: 'A full D7, no stretch', noSel: true,
        banjo: { text: 'Barre fret 7 and strum D. Add your pinky at fret 10 on the 1st string for D7, then try the 4th string. Also try: 4th open, 3rd fret 5, 2nd and 1st fret 7.', strum: true, replay: D7_BARRE },
        why: 'Up the neck, a full D7 is easy. Start with the barre D at fret 7: A, D, F♯ and A.',
        init(L) { L.s = null; L.f = null; L.pk = null; L.alt = false; },
        done: (L: LState) => !!L.pk,
        shape(L: LState): Pos[] { return L.pk === 4 ? [[4, 10], [3, 7], [2, 7], [1, 7]] : D7_BARRE; },
        marks(L) {
          const sev = L.pk && !L.alt, m = [degDot(3, 7, '1', 0), degDot(2, 7, '3', 1)];
          for (const s of [4, 1]) {
            if (sev && s === L.pk) m.push(dot(s, 10, '♭7', SEVC), ghost(s, 7, DEGC[2]));
            else { m.push(degDot(s, 7, '5', 2)); if (!L.pk) m.push(tgt(s, 10)); else if (s === L.pk) m.push(ghost(s, 10, SEVC)); }
          }
          return m;
        },
        scroll: () => 8, hintFret: () => 10,
        extra(L, scr) { return <Row>{play(scr, 'd', 'D')}{play(scr, 'd7', 'D7', !L.pk)}</Row>; },
        x(L, v, scr) { if (L.pk) { L.alt = v === 'd'; scr.update(); } scr.strum(v === 'd' ? D_BARRE : this.shape(L)); },
        coach(L) {
          if (!L.pk) return ['todo', 'Put your pinky three frets above the barre, on the 1st string or the 4th string.', true];
          return ['good', L.pk === 1 ? 'A, D, F♯ and C: every note of D7, and the barre does most of the work. Now try the pinky on the 4th string.' : 'C, D, F♯ and A: every note of D7, with the C on the bottom for a heavier sound. Try the 1st string too.'];
        },
        tap(L, s, f) {
          if ((s === 1 || s === 4) && f === 10) { const was = L.pk; L.pk = s; L.alt = false; if (was && was !== s) L.strumNext = this.shape(L); return null; }
          if ((s === 1 || s === 4) && f === 7) { if (L.pk === s) { L.alt = true; return null; } return 'That\'s the A, the 5, held by the barre. The pinky goes three frets higher.'; }
          if ((s === 1 || s === 4) && f > 7 && f < 10) return `That's ${alias(pitch(s, f).name)}. Keep going: three frets above the barre.`;
          if (s === 3 && f === 7) return 'That\'s the D, the root. It stays put so the chord keeps its 1.';
          return 'The pinky goes three frets above the barre, at fret 10, on the 1st or 4th string.';
        },
        afterTap(L, scr) { if (L.strumNext) { const l = L.strumNext; L.strumNext = null; setTimeout(() => scr.strum(l), 300); } },
        onDone(L, scr) { setTimeout(() => scr.strum(this.shape(L)), 350); },
        nameIt: () => '<b>This works on every barre chord.</b> Three frets above the 5, on the 4th or 1st string, is the ♭7. Barre 5 with pinky 8 is C7. Barre 12 with pinky 15 is G7.',
      },
      {
        t: 'Your turn', head: 'Your turn: G, C, D7, G', noSel: true,
        banjo: { text: 'Play G, C, D7, G on your banjo, four strums each. Then loop it.', strum: true, replay: G_OPEN },
        why: 'Build each chord in order, one note per string on at least three long strings. Listen to what D7 does before G.',
        // Any voicing counts; a valid chord waits for Next chord so a fourth string can be added. D7 needs its D and its C.
        seq: [['G', G_OPEN, ['G', 'B', 'D']], ['C', C_MAJ, ['C', 'E', 'G']], ['D7', D7_EASY, ['D', 'F#', 'A', 'C'], ['D', 'C']], ['G', G_OPEN, ['G', 'B', 'D']]],
        col: { G: C.forest, C: C.rust, D7: C.navy } as Record<string, string>,
        init(L) { L.s = null; L.f = null; L.p = 0; L.pick = {}; L.got = []; L.show = null; },
        done(L) { return L.p >= 4; },
        hintFret: () => 0,
        check(L: LState) {
          const c = this.seq[L.p], l = listPick(L.pick), names = l.map(([s, f]) => pitch(s, f).name), bad = l.filter(([s, f]) => !c[2].includes(pitch(s, f).name)), u = new Set(names);
          return { l, bad, ok: l.length >= 3 && !bad.length && (c[3] ? c[3].every((n: string) => u.has(n)) && u.size >= 3 : u.size === 3) };
        },
        marks(L) {
          const sh = L.show != null ? L.show : L.p >= 4 ? 3 : null;
          if (sh != null) return L.got[sh].map(([s, f]: Pos) => dot(s, f, nameAt(s, f), this.col[this.seq[sh][0]]));
          const m = [];
          if (L.p > 0 && L.p < 4) for (const [s, f] of L.got[L.p - 1]) if (L.pick![s] !== f) m.push(ghost(s, f, this.col[this.seq[L.p - 1][0]]));
          if (L.hint && L.p < 4) for (const [s, f] of this.seq[L.p][1]) if (L.pick![s] !== f) m.push(tgt(s, f));
          for (const [s, f] of listPick(L.pick)) m.push(dot(s, f, nameAt(s, f), this.col[this.seq[L.p][0]]));
          return m;
        },
        extra(L, scr) {
          return <>
            <Row>{this.seq.map(([n]: [string], i: number) => {
              const c = this.col[n], done = i < L.p, now = i === L.p;
              return <Btn key={i} small disabled={!done} onPress={() => scr.x(String(i))} title={n}
                style={[{ minHeight: 48, borderRadius: 12 }, done && { backgroundColor: c, borderColor: c }, now && { borderColor: c, borderWidth: 2 }, i === L.show && { borderColor: C.ink, borderWidth: 3 }, { opacity: 1 }]}>
                <Text style={{ fontWeight: '800', fontSize: 18.5, color: done ? C.white : now ? c : C.ink }}>{n}</Text></Btn>;
            })}</Row>
            {this.done(L) ? <Btn small play title="Play all four" style={{ marginTop: 10, flex: 0 }} onPress={() => scr.x('all')} />
              : this.check(L).ok ? <Btn small kind="primary" title={L.p === 3 ? 'Finish' : 'Next chord ›'} style={{ marginTop: 10, flex: 0 }} onPress={() => scr.x('next')} /> : null}
          </>;
        },
        async x(L, v, scr) {
          if (v === 'next') { if (!this.check(L).ok) return; L.got[L.p] = listPick(L.pick); L.p++; L.pick = {}; L.hint = false; L.okKey = null; return scr.update(); }
          if (v === 'all') { const t = seqNext(); for (let i = 0; i < 4; i++) { L.show = i; scr.update(); downUp(strumList(L.got[i])); await wait(BAR); if (t !== seqCurrent()) return; } L.show = null; return scr.update(); }
          const i = +v; if (i >= L.p) return;
          L.show = L.show === i ? null : i; scr.update();
          if (L.show != null) { scr.scrollToFret(shapeMid(L.got[i]), true); scr.strum(L.got[i]); }
        },
        coach(L) {
          if (this.done(L)) return ['good', 'Home. D7\'s C sits one fret above B, a note of G, and wants to drop into it. Tap Play all four to hear your progression.'];
          const c = this.seq[L.p], { l, bad, ok } = this.check(L);
          if (ok) return ['good', `That's ${c[0]}${l.length < 4 ? '. Add a fourth string if you like, then tap' : '. Tap'} ${L.p === 3 ? 'Finish' : 'Next chord'}.`];
          if (bad.length) return ['todo', `${bad.map(([s, f]: Pos) => `${alias(pitch(s, f).name)} on the ${ord(s)} string`).join(' and ')} ${bad.length > 1 ? 'aren\'t' : 'isn\'t'} in ${c[0]}. Move it or lift it.`, true];
          if (l.length >= 3 && L.p === 2 && !l.some(([s, f]: Pos) => pitch(s, f).name === 'C')) return ['todo', 'D7 needs its C. Add a C on one of the strings.', true];
          if (l.length) return ['todo', `${[...new Set(l.map(([s, f]: Pos) => sharp(pitch(s, f).name)))].join(', ')} so far. Keep going: at least three strings.`, true];
          return ['todo', ['Build G anywhere on the neck, one note per string on at least three strings. The easiest: the open strings.', 'Nice, that\'s G. Now build C, anywhere you like. Near the nut, try 2-0-1-2. The faint dots show your G.', 'That\'s C. Now D7. From the 2-0-1-2 C, keep fret 1 on the 2nd string and play 0-2-1-0. Or barre fret 7, pinky at 10.', 'That\'s D7. Hear how it leans? Its C wants to drop one fret to B. Land on G, anywhere on the neck.'][L.p], true];
        },
        tap(L, s, f) {
          L.show = null; const pk = L.pick!; if (pk[s] === f) delete pk[s]; else pk[s] = f;
          const ck = this.check(L), key = ck.l.map((x: Pos) => x.join(':')).join(',');
          if (ck.ok && L.okKey !== key) { L.okKey = key; setTimeout(() => void strumNotes(strumList(ck.l), 60), 300); }
          return null;
        },
      },
    ],
  },

  diatonic: {
    state: 'dia', chapter: 'diatonic', minutes: 8,
    why: 'G, C and D7 belong together because <b>they come from the same scale</b>. Start on any note of G major, take every other note, and you get seven chords.',
    outcomes: ['Build a chord on any note of the G major scale', 'Tell major, minor and diminished apart by counting frets', 'See where D7 comes from'],
    recap: [['Every other note', 'Start on any note of G major and take every other note. Those three notes make a chord.'],
      ['Big and small gaps', 'A big gap is 4 frets, a small gap is 3. Big then small is major. Small then big is minor.'],
      ['Three major, three minor', 'G, C and D are major. Am, Bm and Em are minor, because their first gap takes in B–C or F♯–G, the scale\'s two tight pairs.'],
      ['One diminished', 'F♯, A, C: two small gaps. It\'s D7 without the D.'],
      ['D7 lives here', 'Take one more every-other note above D and you get C. D, F♯, A, C is D7, the chord that pulls back to G.']],
    bridge: '',
    muted5: 'That\'s the short 5th string. It stays muted while we work on chords.',
    steps: [
      {
        t: 'Stack the scale', head: 'Build chords from the scale', noSel: true,
        banjo: { text: 'Play your chords on the top three strings: G open, Am at 2, Bm at 4, C at 5, D at 7, Em at 9, F♯dim at 11. Then play every position of one chord under Frets.', strum: true, replay: G_OPEN },
        why: 'A chord needs three notes. Pick them from one scale: start on any note and take every other note. G gives G, B and D.',
        init(L) { L.s = null; L.f = null; L.last = 0; L.made = [0]; L.pos = {}; },
        done: () => true, quietBanjo: true,
        top(L, scr) { const c = DIA[L.last]; return <View>{letterStrip(c.i, 'G major scale · tap a note to build its chord', scr)}<NotesLine lead="Every other note" names={c.t.map(sharp)} />{posRow(L, L.last, scr)}</View>; },
        marks: (L: LState) => posDots(L, L.last),
        extra(L, scr) { return <Btn small play title="Play chord" style={{ marginTop: 10, flex: 0 }} onPress={() => scr.x('play')} />; },
        x(L, v, scr) {
          const go = () => { const sh = shapeOf(L, L.last); scr.scrollToFret(shapeMid(sh), true); scr.strum(sh); };
          if (v === 'play') return go();
          if (v.startsWith('pos:')) { L.pos[L.last] = +v.slice(4); scr.update(); return go(); }
          const i = +v; L.last = i; if (!L.made.includes(i)) L.made.push(i); L.msg = null; scr.update(); go();
        },
        coach(L) {
          const c = DIA[L.last], t = c.t.map(sharp);
          const how = `Start on ${t[0]} and take every other note of the scale (wrapping back to G after F♯): ${t[0]}, ${t[1]} and ${t[2]}.`;
          return ['todo', `${how} ${L.made.length < 3 ? 'Tap any other note to build its chord the same way.' : 'Each chord also lives in other spots: try the frets under the strip.'}`];
        },
        tap() { return null; },
      },
      {
        t: 'Major or minor?', head: 'Major or minor?', noSel: true,
        banjo: { text: 'Play all seven on the top three strings, from G up to F♯dim (frets 11, 10, 10). Which sound bright, which dark?', strum: true, replay: G_OPEN },
        why: 'Some of these chords sound bright, some dark. The line below counts the frets between notes: a big gap is 4, a small gap is 3. Big then small is major. Small then big is minor.',
        init(L) { L.s = null; L.f = null; L.sel = null; L.seen = []; },
        done: (L: LState) => L.seen.length >= 7,
        top(L, scr) {
          return <View><DChips>{DIA.map(c => { const k = L.seen.includes(c.i); return <DChip key={c.i} q={k ? c.q : null} on={L.sel === c.i} onPress={() => scr.x(String(c.i))}
            title={k ? (c.q === 'dim' ? sharp(c.t[0]) + '?' : c.name) : sharp(c.t[0])} sub={k ? (c.q === 'maj' ? 'major' : c.q === 'min' ? 'minor' : 'odd one') : 'tap'} />; })}</DChips>
            {L.sel != null && <CountLine c={DIA[L.sel]} />}</View>;
        },
        marks: (L: LState) => (L.sel != null ? diaDots(DIA[L.sel]) : []),
        x(L, v, scr) { const i = +v, c = DIA[i]; L.sel = i; if (!L.seen.includes(i)) L.seen.push(i); scr.update(); scr.scrollToFret(c.shape[0][1]); scr.strum(c.shape); },
        coach(L) {
          if (this.done(L)) return ['good', 'Three major (G, C, D), three minor (Am, Bm, Em), and one odd one: F♯. The next step looks at it.'];
          if (L.sel == null) return ['todo', 'Tap each note to see its chord.'];
          const c = DIA[L.sel], a = sharp(c.t[0]), b = sharp(c.t[1]), z = sharp(c.t[2]), left = 7 - L.seen.length ? ` ${cap(NUMW[7 - L.seen.length])} to go.` : '';
          if (c.q === 'dim') return ['todo', `${a} to ${b} is a small gap, so it looks minor. But ${b} to ${z} is small too. Hold that thought.${left}`];
          return ['todo', c.q === 'maj' ? `${a} to ${b} is a big gap, ${b} to ${z} a small one: major.${left}` : `${a} to ${b} is a small gap, ${b} to ${z} a big one: minor. That small first gap is the lowered 3 from Minor Chords.${left}`];
        },
        tap() { return null; },
      },
      {
        t: 'Where minor comes from', head: 'How minor got into a major scale', noSel: true,
        banjo: { text: 'On your 3rd string, play A, B, C (frets 2, 4, 5). Hear the small last step? That half step makes A to C only 3 frets.', strum: false, replay: [[3, 2], [3, 4], [3, 5]] },
        why: 'Why three minor chords? Most G major neighbors are 2 frets apart, but B–C and F♯–G are just 1 fret (a half step). A gap that takes in one of those comes out a fret short.',
        init(L) { L.s = null; L.f = null; L.sel = null; L.seen = []; },
        done: (L: LState) => [1, 2, 5].every(i => L.seen.includes(i)),
        top(L, scr) {
          return <View><DChips>{DIA.map(d => <DChip key={d.i} q={L.seen.includes(d.i) ? d.q : null} on={L.sel === d.i} onPress={() => scr.x(String(d.i))} title={d.q === 'dim' ? sharp(d.t[0]) + '?' : d.name} />)}</DChips>
            {L.sel != null && <CountLine c={DIA[L.sel]} hs />}</View>;
        },
        marks: (L: LState) => (L.sel != null ? diaDots(DIA[L.sel]) : []),
        x(L, v, scr) { const i = +v, c = DIA[i]; L.sel = i; if (!L.seen.includes(i)) L.seen.push(i); scr.update(); scr.scrollToFret(c.shape[0][1]); scr.strum(c.shape); },
        coach(L) {
          if (this.done(L) && (L.sel == null || DIA[L.sel].q === 'min')) return ['good', 'G major has two tight pairs: B–C and F♯–G. A chord whose first gap takes one in comes out minor.'];
          if (L.sel == null) return ['todo', 'Tap Am to see which steps sit between its 1 and its 3.'];
          const c = DIA[L.sel], a = sharp(c.t[0]), b = sharp(c.t[1]), st = [0, 1].map(k => (STEPS[(c.i + k) % 7] === 2 ? 'whole' : 'half')), left = [1, 2, 5].filter(i => !L.seen.includes(i)).map(i => DIA[i].name);
          const more = left.length ? ` Try ${orList(left)}.` : '';
          if (c.q === 'maj') return ['todo', `${a} to ${b}: 2 + 2 = 4 frets. No tight pair in the way, so the first gap is big: major.${more}`];
          if (c.q === 'min') return ['todo', `${a} to ${b} takes in the ${st[0] === 'half' ? `${a}–${sharp(GSC[(c.i + 1) % 7])}` : `${sharp(GSC[(c.i + 1) % 7])}–${b}`} tight pair: 2 + 1 = 3 frets. Small first gap: minor.${more}`];
          return ['todo', `${a} to ${b} takes in F♯–G, and ${b} to ${sharp(c.t[2])} takes in B–C. Both gaps come out small. More on that next.${more}`];
        },
        tap() { return null; },
      },
      {
        t: 'The odd one', head: 'Two small gaps', noSel: true,
        banjo: { text: 'Play F♯, A, C on the top three strings (frets 11, 10, 10). Then move your 1st-string finger to fret 11 for F♯ minor. Hear how tense the first one is?', strum: true, replay: DIA[6].shape },
        why: 'One chord didn\'t fit: F♯, A, C. Both of its gaps are small. Compare it with a real minor chord.',
        init(L) { L.s = null; L.f = null; L.up = false; L.alt = false; },
        done: (L: LState) => L.up,
        marks(L) { const mn = L.up && !L.alt; return [degDot(3, 11, '1', 0), degDot(2, 10, '♭3', 1), mn ? degDot(1, 11, '5', 2) : degDot(1, 10, '♭5', 2), ...(L.up ? [ghost(1, mn ? 10 : 11, DEGC[2])] : [tgt(1, 11)])]; },
        scroll: () => 10,
        extra(L, scr) { return <Row>{play(scr, 'dim', 'F♯ A C')}{play(scr, 'min', 'F♯ A C♯', !L.up)}</Row>; },
        x(L, v, scr) { if (L.up) { L.alt = v === 'dim'; scr.update(); } scr.strum(v === 'dim' ? DIA[6].shape : F_SHARP_MIN); },
        coach(L) { return L.up ? ['good', 'F♯ minor is F♯, A, C♯. G major has C, not C♯, so F♯ gets the squeezed version. Tap both to compare.'] : ['todo', 'Move the C on the 1st string up one fret, to C♯, and listen.']; },
        tap(L, s, f) {
          if (s === 1 && f === 11) { L.up = true; L.alt = false; return null; }
          if (s === 1 && f === 10) { if (L.up) { L.alt = true; return null; } return 'That\'s the C. Move it up one fret.'; }
          return 'Move the C on the 1st string (fret 10) up one fret.';
        },
        onDone(L, scr) { setTimeout(() => scr.strum(F_SHARP_MIN), 350); },
        nameIt: () => '<b>Musicians call F♯, A, C a diminished chord</b>: <b>1, ♭3, ♭5</b>. Both gaps are small, and that squeeze makes it tense.',
      },
      {
        t: 'Where D7 comes from', head: 'D7 is in the scale', noSel: true,
        banjo: { text: 'Barre fret 7 for D, then add your pinky at fret 10 on the 1st string for D7. Every note is in G major.', strum: true, replay: D7_BARRE },
        why: 'Back to the D chord: every other note starting on D gives D, F♯ and A. Take one more every-other note and see what you get.',
        init(L) { L.s = null; L.f = null; L.sev = false; L.view = 'd7'; },
        done: (L: LState) => L.sev,
        top(L, scr) { const on = L.sev && L.view !== 'd'; return <View>{letterStrip(4, 'G major scale', scr)}{on ? <NotesLine lead="Notes 1, 3, 5 and ♭7" names={['D', 'F♯', 'A', 'C']} /> : <NotesLine lead="Notes 1, 3 and 5" names={['D', 'F♯', 'A']} />}</View>; },
        marks(L) { const on = L.sev && L.view !== 'd', noD = L.sev && L.view === 'nod'; return [degDot(4, 7, '5', 2), noD ? ghost(3, 7, DEGC[0]) : degDot(3, 7, '1', 0), degDot(2, 7, '3', 1), on ? dot(1, 10, '♭7', SEVC) : degDot(1, 7, '5', 2)]; },
        scroll: () => 8,
        extra(L, scr) { return <Row>{play(scr, 'd', 'D')}{play(scr, 'd7', 'D7', !L.sev)}{play(scr, 'nod', 'No D', !L.sev)}</Row>; },
        x(L, v, scr) {
          if (v === 'd' || v === 'd7' || v === 'nod') { if (L.sev) { L.view = v; L.msg = null; scr.update(); } return scr.strum(v === 'd' ? D_BARRE : v === 'd7' ? D7_BARRE : [[4, 7], [2, 7], [1, 10]]); }
          const i = +v; void playNote('banjo', mp(3, (PC(GSC[i]) - PC('G') + 12) % 12));
          if (i === 3) { L.sev = true; L.view = 'd7'; L.msg = null; scr.update(); setTimeout(() => scr.strum(D7_BARRE), 350); return; }
          L.msg = i === 2 ? 'B comes right after A. Skip it and take the next one.' : [4, 6, 1].includes(i) ? `${sharp(GSC[i])} is already in the D chord. Keep going: after A, skip one and take the next.` : `${sharp(GSC[i])} isn't next. After A, skip one note and take the next.`;
          scr.update();
        },
        coach(L) {
          if (L.sev && L.view === 'nod') return ['good', 'Take away the D and F♯, A, C are left. F♯dim is D7 without its root, so it can stand in for D7.'];
          return L.sev ? ['good', 'D, F♯, A, C: D7, straight from G major. Its C is the ♭7 from Seventh Chords. Now tap No D and see what\'s left.']
            : ['todo', 'D, F♯ and A are every other note starting on D. Take one more every-other note: after A, skip one and tap the next.'];
        },
        tap() { return null; },
      },
      {
        t: 'Your turn', head: 'Your turn: make a loop', noSel: true,
        banjo: { text: 'Play your three chords, four strums each, and loop them. Then switch to Near the nut: the same loop fits in frets 0 to 4.', strum: true, replay: G_OPEN },
        why: 'Pick any three of the seven chords and loop them. They come from one scale, so they belong together. Let your ear decide.',
        init(L) { stopBacking(); L.s = null; L.f = null; L.loop = []; L.sel = null; L.pos = {}; L.area = 'usual'; L.playing = false; L.bpm = L.bpm || 100; },
        done: (L: LState) => L.loop.length >= 3,
        top(L, scr) {
          return <View>
            <Seg label="Neck area" items={AREAS} on={L.area} onPick={k => scr.x(`area:${k}`)} />
            <DChips>{DIA.map(c => { const p = L.loop.includes(c.i), off = !p && L.loop.length >= 3; return <DChip key={c.i} q={c.q} pick={p} dim={off} on={L.playing && L.sel === c.i} onPress={() => scr.x(String(c.i))} title={c.name} sub={POS[c.i][posIdx(L, c.i)].join('-')} />; })}</DChips>
            {L.sel != null && posRow(L, L.sel, scr)}
          </View>;
        },
        marks: (L: LState) => (L.sel != null ? posDots(L, L.sel) : []),
        extra(L, scr) {
          return <>
            <Row><Btn small title="Clear" disabled={!L.loop.length} onPress={() => scr.x('clear')} />
              <Btn small kind={L.playing ? 'primary' : 'secondary'} play={!L.playing} title={L.playing ? '■ Stop' : 'Play backing'} disabled={L.loop.length < 3} onPress={() => scr.x('play')} /></Row>
            <Seg label="Tempo" style={{ marginTop: 10, marginBottom: 0 }} items={[['80', 'Slow'], ['100', 'Medium'], ['120', 'Fast']]} on={String(L.bpm)} onPick={k => scr.x(`bpm:${k}`)} />
          </>;
        },
        async x(L, v, scr) {
          const show = (i: number) => { const sh = shapeOf(L, i); scr.scrollToFret(shapeMid(sh), true); scr.strum(sh); };
          const bars = () => L.loop.map((i: number) => ({ root: bassOf(DIA[i].t[0]), fifth: bassOf(DIA[i].t[2]), chick: strumList(shapeOf(L, i)) }));
          const run = () => { L.playing = true; void startBacking(bars(), L.bpm, bar => { L.sel = L.loop[bar]; scr.update(); scr.scrollToFret(shapeMid(shapeOf(L, L.sel))); }, () => scr.alive() && L.step === 6 && L.playing); };
          if (v === 'clear') { stopBacking(); L.playing = false; L.loop = []; L.sel = null; return scr.update(); }
          if (v.startsWith('bpm:')) { L.bpm = +v.slice(4); scr.update(); if (L.playing) run(); return; }
          if (v.startsWith('area:')) { L.area = v.slice(5); L.pos = {}; scr.update(); if (L.playing) run(); else if (L.sel != null) show(L.sel); return; }
          if (v.startsWith('pos:')) { if (L.sel == null) return; L.pos[L.sel] = +v.slice(4); scr.update(); if (L.playing) run(); else show(L.sel); return; }
          if (v === 'play') { if (L.playing) { stopBacking(); L.playing = false; return scr.update(); } run(); return scr.update(); }
          const i = +v;
          if (L.loop.includes(i)) { L.loop = L.loop.filter((x: number) => x !== i); L.sel = L.loop.length ? L.loop[L.loop.length - 1] : null; if (L.playing && L.loop.length < 3) { stopBacking(); L.playing = false; } scr.update(); return; }
          if (L.loop.length >= 3) return;
          L.loop.push(i); L.sel = i; scr.update(); if (L.playing) run(); else show(i);
        },
        coach(L) {
          const n = L.loop.map((i: number) => DIA[i].name);
          if (this.done(L)) {
            const fr = L.loop.flatMap((i: number) => POS[i][posIdx(L, i)]), lo = Math.min(...fr), hi = Math.max(...fr);
            return ['good', `${n.join(', ')}: your first progression, in frets ${lo} to ${hi}. Tap Play backing and play along.${L.area === 'usual' ? ' Now try Near the nut: less hand movement.' : ' They all come from one scale.'}`];
          }
          return ['todo', n.length ? `${n.join(', ')} so far. ${cap(NUMW[3 - n.length])} more. Tap a picked chord again to take it out.` : 'Tap any three chords. They play in the order you pick them.'];
        },
        tap() { return null; },
      },
    ],
  },
};
export const chapterIndex = (id: string) => CH.findIndex(c => c.id === id);
export { NUMC, TUNING };
