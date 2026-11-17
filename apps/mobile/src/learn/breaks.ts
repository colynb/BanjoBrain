// Lead breaks written in Guitar Pro and converted by scripts/musicxml-to-break.py.
// Test material only: not lesson content, and not shown to students.
import { pitch } from './music.ts';

export type Legato = 'hammer' | 'pull' | 'slide';
export type BreakNote = {
  measure: number; beat: number; start: number; duration: number; // beats are quarter notes
  pass?: number; // 2 on the second time through a repeated bar
  string: number; fret: number; midi: number; note: string; sample: string;
  bend?: { semitones: number; releaseAt?: number };
  grace?: boolean; // played just before `start`, taking no time in the bar
  legato?: Legato; // sounded by the left hand: the string keeps ringing from the note before it, no new pick
  shift?: boolean; // shift slide: the note before glides up or down to this one, then this one is picked
};
export type Break = { instrument?: 'banjo' | 'guitar'; title: string; tempo: number; timeSignature: number[]; lengthBeats: number; events: BreakNote[]; warnings: string[]; skippedTracks?: string[] };

// One picked string, in seconds from the start of the break. Hammer-ons, pull-offs, slides and bends
// change its pitch while it rings: `pitch` lists detune targets (cents above `midi`), `glide` ramps into one.
export type PitchPoint = { t: number; cents: number; glide?: boolean };
export type Voice = { at: number; ring: number; midi: number; string: number; pitch: PitchPoint[]; kind?: 'guitar' }; // no kind: banjo
export type Cue = { i: number; at: number }; // when to light up event i
export type Schedule = { voices: Voice[]; cues: Cue[] };

// Guitar Pro writes the open 5th string as fret 0; the app's neck calls that spot fret 5.
export const boardFret = (s: number, f: number) => (s === 5 && f === 0 ? 5 : f);

// Guitar breaks (backing parts) are in standard tuning; string 1 is the high E.
const GUITAR: Record<number, number> = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };

// Problems that would make the break sound or show wrong. Empty means it is safe to play.
export function checkBreak(b: Break): string[] {
  const out: string[] = [];
  b.events.forEach((e, i) => {
    const where = `bar ${e.measure} beat ${e.beat}`;
    if (b.instrument === 'guitar') {
      if (!GUITAR[e.string]) { out.push(`${where}: no guitar string ${e.string}`); return; }
      if (GUITAR[e.string] + e.fret !== e.midi) out.push(`${where}: guitar string ${e.string} fret ${e.fret} is not ${e.note}`);
    } else {
      if (!(e.string >= 1 && e.string <= 5)) { out.push(`${where}: no string ${e.string}`); return; }
      if (e.string === 5 && e.fret > 0 && e.fret <= 5) { out.push(`${where}: the 5th string has no fret ${e.fret}`); return; }
      if (pitch(e.string, boardFret(e.string, e.fret)).midi !== e.midi) out.push(`${where}: string ${e.string} fret ${e.fret} is not ${e.note}`);
    }
    if (i && e.start < b.events[i - 1].start) out.push(`${where}: notes are out of order`);
    if (e.start + e.duration > b.lengthBeats) out.push(`${where}: runs past the end`);
    if (e.legato && !b.events.slice(0, i).some(p => p.string === e.string)) out.push(`${where}: ${e.legato} has no earlier note on string ${e.string}`);
  });
  return out;
}

const RING_MAX = 1.6; // seconds a note may ring before it fades
const BEND_TIME = 0.08; // seconds to push a bend up or let it back down
const SLIDE_TIME = 0.1; // longest a slide takes to arrive
const GRACE = 0.125; // beats a grace note comes before its main note (a 32nd note)
// A grace note that slides into its main note needs time to be heard and then travel, whatever the tempo:
// it sounds this many seconds early, rings briefly, then glides for SLIDE_TIME.
const SLIDE_LEAD = 0.14;
// Two strings picked at once on the same note (the open 5th and the 1st at fret 5) would play one recording twice in
// perfect step, doubling its level into a harsh peak. Real strings never line up exactly, so the second one sounds a
// touch later and a few cents sharp.
const UNISON_GAP = 0.008, UNISON_CENTS = 6;

// A banjo string stops ringing when it is picked again, so each voice rings until the next pick on its string.
// `backing` (a guitar part) plays along at the same tempo, repeated to fill the break; it only sounds, with no cues.
export function scheduleBreak(b: Break, bpm: number, backing?: Break): Schedule {
  const sec = 60 / bpm;
  const slidesIn = (i: number) => { const e = b.events[i]; return b.events.slice(i + 1).find(n => n.string === e.string)?.legato === 'slide'; };
  const raw = (e: BreakNote, i: number) => e.start * sec - (!e.grace ? 0 : slidesIn(i) ? SLIDE_LEAD : GRACE * sec);
  // A grace note on the very first beat would land before the start, so the whole break starts that much later.
  const lead = Math.max(0, ...b.events.map((e, i) => -raw(e, i)));
  const when = (e: BreakNote, i: number) => raw(e, i) + lead, end = b.lengthBeats * sec + lead;
  const voices: Voice[] = [], cues: Cue[] = [], ringing: Record<number, { v: Voice; cents: number; at: number }> = {};
  b.events.forEach((e, i) => {
    const at = when(e, i), held = ringing[e.string];
    cues.push({ i, at });
    // Glide the ringing string to this note's pitch, arriving as this note sounds.
    const glide = () => {
      const cents = (e.midi - held.v.midi) * 100, t = at - held.v.at, from = Math.max(held.at - held.v.at, t - SLIDE_TIME);
      held.v.pitch.push({ t: from, cents: held.cents }, { t, cents, glide: true });
      held.cents = cents; held.at = at;
    };
    if (e.legato && held) {
      if (e.legato === 'slide') glide();
      else { const cents = (e.midi - held.v.midi) * 100; held.v.pitch.push({ t: at - held.v.at, cents }); held.cents = cents; held.at = at; }
    } else {
      if (e.shift && held) glide();
      const twin = voices.some(o => o.midi === e.midi && Math.abs(o.at - at) < 0.001);
      const v: Voice = { at: twin ? at + UNISON_GAP : at, ring: 0, midi: e.midi, string: e.string, pitch: twin ? [{ t: 0, cents: UNISON_CENTS }] : [], ...(b.instrument === 'guitar' ? { kind: 'guitar' as const } : {}) };
      voices.push(v); ringing[e.string] = { v, cents: twin ? UNISON_CENTS : 0, at };
    }
    if (e.bend?.semitones) {
      const r = ringing[e.string], t = at - r.v.at, up = Math.min(BEND_TIME, Math.max(e.duration * sec, 0.05) / 2), top = r.cents + Math.round(e.bend.semitones * 100);
      r.v.pitch.push({ t, cents: r.cents }, { t: t + up, cents: top, glide: true });
      if (e.bend.releaseAt != null) {
        const down = t + e.bend.releaseAt * sec;
        r.v.pitch.push({ t: down, cents: top }, { t: down + up, cents: r.cents, glide: true });
      }
    }
  });
  voices.forEach((v, k) => {
    const next = voices.slice(k + 1).find(n => n.string === v.string && n.at > v.at);
    v.ring = Math.min(RING_MAX + (v.pitch.at(-1)?.t ?? 0), (next ? next.at : end + RING_MAX) - v.at);
  });
  if (backing && backing.lengthBeats > 0) {
    const len = backing.lengthBeats, events = Array.from({ length: Math.ceil(b.lengthBeats / len) }, (_, k) => backing.events.map(e => ({ ...e, start: e.start + k * len })))
      .flat().filter(e => e.start < b.lengthBeats);
    const back = scheduleBreak({ ...backing, instrument: 'guitar', events, lengthBeats: b.lengthBeats }, bpm);
    voices.push(...back.voices.map(v => ({ ...v, at: v.at + lead })));
  }
  return { voices, cues };
}
