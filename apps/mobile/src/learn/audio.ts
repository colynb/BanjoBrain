// One audio clock for every sound in Learn: single notes, strums and the boom-chick backing.
// Ported from the prototype's Web Audio code; react-native-audio-api mirrors that API natively.
import { AppState, Platform } from 'react-native';
import { Asset } from 'expo-asset';
import { AudioContext, AudioManager, type AudioBuffer, type AudioBufferSourceNode, type AudioNode, type GainNode } from 'react-native-audio-api';
import type { Schedule, Voice } from './breaks';
import { banjoSamples } from '../banjo-samples';
import { pianoSamples } from '../piano-samples';
import { guitarSamples } from '../guitar-samples';
import { NAMES } from './music';

export type Kind = 'banjo' | 'piano' | 'guitar';
let ctx: AudioContext | null = null;
let sessionReady = false;
const buffers: Record<string, Promise<AudioBuffer> | undefined> = {};

function context() {
  if (!ctx) ctx = new AudioContext();
  if (!sessionReady && Platform.OS !== 'web') {
    sessionReady = true;
    // Play through the silent switch, alongside other audio; never record.
    AudioManager.setAudioSessionOptions({ iosCategory: 'playback', iosOptions: ['mixWithOthers'] });
    void AudioManager.setAudioSessionActivity(true).catch(() => { sessionReady = false; });
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}
AppState.addEventListener('change', s => { if (s !== 'active') { stopBacking(); seqCancel(); stopBreak(); void ctx?.suspend().catch(() => {}); } });

// Piano samples stop at D5, so higher piano notes use the octave below at double speed.
function sampleFor(kind: Kind, midi: number) {
  const up = kind === 'piano' && midi > 74, src = up ? midi - 12 : midi;
  const label = `${NAMES[src % 12]}${Math.floor(src / 12) - 1}`;
  return { key: `${kind}:${label}`, module: (kind === 'piano' ? pianoSamples : kind === 'guitar' ? guitarSamples : banjoSamples)[label], rate: up ? 2 : 1 };
}
export function loadSample(kind: Kind, midi: number) {
  const { key, module } = sampleFor(kind, midi);
  if (!module) return Promise.reject(new Error(`No sample for ${key}`));
  return buffers[key] ??= (async () => {
    const asset = await Asset.fromModule(module).downloadAsync();
    return context().decodeAudioData(asset.localUri ?? asset.uri);
  })().catch(e => { delete buffers[key]; throw e; });
}

// Play buttons pulse while their sound plays: every note marks the clock.
export let lastSound = 0;
const mark = () => { lastSound = Date.now(); };

// Every note that sounds is announced, so any fretboard on screen can light the dot that plays it.
type SoundListener = (midi: number) => void;
const listeners = new Set<SoundListener>();
export function onSound(l: SoundListener) { listeners.add(l); return () => { listeners.delete(l); }; }
const announce = (midi: number) => listeners.forEach(l => l(midi));

// Every node left connected costs the audio thread work on each cycle, even when silent, so finished notes and
// spent volume stages are disconnected. Without this they pile up over a session until the audio crackles.
const unplug = (...nodes: AudioNode[]) => nodes.forEach(n => { try { n.disconnect(); } catch { /* already gone */ } });
const whenDone = (src: AudioBufferSourceNode, ...nodes: AudioNode[]) => { src.onEnded = () => unplug(src, ...nodes); };

function out(gain: number) {
  // No compressor node here, so the master runs lower than the prototype's to leave headroom for strums.
  const c = context(), master = c.createGain();
  master.gain.value = gain * 0.75; master.connect(c.destination);
  return master;
}
// The piano samples were recorded about 9 dB quieter than the banjo (peaks near -21 dB vs -2 to -7 dB),
// so each instrument gets its own level to make a tapped key as loud as a tapped string.
const LEVEL: Record<Kind, number> = { banjo: 0.75, piano: 2.1, guitar: 0.75 };
export async function play(kind: Kind, midi: number) {
  mark();
  try {
    const c = context(), buf = await loadSample(kind, midi), { rate } = sampleFor(kind, midi);
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = buf; src.playbackRate.value = rate; g.gain.value = LEVEL[kind];
    src.connect(g); g.connect(c.destination); whenDone(src, g); src.start(c.currentTime + 0.005); announce(midi);
  } catch { /* A missing sound never blocks the lesson. */ }
}
export const STRUM_GAP = 45;
// light: false keeps backing notes (drones, accompaniment) from lighting dots on the fretboard.
export async function strumNotes(midis: number[], gap = STRUM_GAP, kind: Kind = 'banjo', light = true) {
  mark();
  try {
    const c = context(), bufs = await Promise.all(midis.map(m => loadSample(kind, m))), master = out(0.6), t0 = c.currentTime + 0.03;
    let left = bufs.length;
    bufs.forEach((b, i) => {
      const src = c.createBufferSource(), g = c.createGain();
      src.buffer = b; src.playbackRate.value = sampleFor(kind, midis[i]).rate; g.gain.value = (1 - i * 0.05) * LEVEL[kind] / LEVEL.banjo;
      src.connect(g); g.connect(master);
      src.onEnded = () => { unplug(src, g); if (--left === 0) unplug(master); };
      src.start(t0 + i * gap / 1000);
    });
    // Keep the pulse alive across a long roll, and light each note as it sounds.
    for (let i = 1; i < midis.length; i++) setTimeout(mark, i * gap);
    if (light) midis.forEach((m, i) => setTimeout(() => announce(m), 30 + i * gap));
  } catch { /* ignore */ }
}

// Sequences (Play the scale, chord progressions) cancel each other through one token.
let seqToken = 0;
export const seqNext = () => ++seqToken;
export const seqCurrent = () => seqToken;
export const seqCancel = () => { seqToken++; };
export const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
export const NOTE_GAP = 800, TUNE_GAP = 1200;

// Chord sequences play one bar per chord; a strum in a sequence is a down strum then an up strum half a bar later.
export const ROLL_GAP = 170, BAR = 8 * ROLL_GAP;
export function downUp(midis: number[]) {
  const t = seqToken; void strumNotes(midis, 60);
  setTimeout(() => { if (t === seqToken) void strumNotes([...midis].reverse(), 60); }, BAR / 2);
}

// Boom-chick backing: each chord gets one bar (bass root, short strum, bass 5, strum), scheduled ahead on the audio clock.
export type Bar = { root: number; fifth: number; chick: number[]; roll?: number[] };
type Backing = { timer: ReturnType<typeof setInterval>; timers: ReturnType<typeof setTimeout>[]; master?: GainNode };
let backing: Backing | null = null;
export const backingOn = () => !!backing;
export function stopBacking() {
  if (!backing) return;
  clearInterval(backing.timer); backing.timers.forEach(clearTimeout);
  const m = backing.master; if (m) setTimeout(() => unplug(m), 800); // after the last notes ring out
  backing = null;
}
export async function startBacking(bars: Bar[], bpm: number, onBar: (bar: number) => void, alive: () => boolean) {
  stopBacking();
  const c = context(), all = [...new Set(bars.flatMap(b => [b.root, b.fifth, ...b.chick, ...(b.roll || [])]))];
  const bufs: Record<number, { buf: AudioBuffer; rate: number }> = {};
  try { await Promise.all(all.map(async m => { bufs[m] = { buf: await loadSample('banjo', m), rate: sampleFor('banjo', m).rate }; })); } catch { return; }
  if (!alive()) return;
  const master = out(0.55);
  const voice = (m: number, t: number, gain: number, dur: number) => {
    const { buf, rate } = bufs[m], src = c.createBufferSource(), g = c.createGain();
    src.buffer = buf; src.playbackRate.value = rate;
    g.gain.setValueAtTime(gain, t); g.gain.setTargetAtTime(0, t + dur, 0.04);
    src.connect(g); g.connect(master); whenDone(src, g); src.start(t); src.stop(t + dur + 0.4);
  };
  const beat = 60 / bpm, me: Backing = { timer: 0 as unknown as ReturnType<typeof setInterval>, timers: [] };
  let next = c.currentTime + 0.1, n = 0;
  backing = me; me.master = master;
  me.timer = setInterval(() => {
    if (backing !== me) return;
    if (!alive()) { stopBacking(); return; }
    while (next < c.currentTime + 0.15) {
      const bar = Math.floor(n / 4) % bars.length, k = n % 4, b = bars[bar], t = next;
      mark();
      if (b.roll) { voice(b.roll[k * 2], t, 0.8, beat * 0.9); voice(b.roll[k * 2 + 1], t + beat / 2, 0.8, beat * 0.9); }
      else if (k === 0 || k === 2) voice(k === 0 ? b.root : b.fifth, t, 0.95, beat * 0.85);
      else b.chick.forEach((m, i) => voice(m, t + i * 0.012, 0.5, 0.11));
      if (k === 0) me.timers.push(setTimeout(() => { if (backing === me) onBar(bar); }, Math.max(0, (t - c.currentTime) * 1000)));
      next += beat; n++;
    }
  }, 25);
}

// Lead breaks (test player): every note is timed on the audio clock, so timing never drifts.
// A note fades when its string is picked again; bends, hammer-ons, pull-offs and slides move its pitch with detune.
// Notes are built about a second before they sound, not all up front: every waiting node costs the audio thread
// work on each cycle, and a whole break's worth at once overloads it (crackling, then silence). Finished notes are
// disconnected so the graph stays small.
const LOOKAHEAD = 1.0;
type BreakRun = { stop: () => void };
let breakRun: BreakRun | null = null;
export const breakOn = () => !!breakRun;
export function stopBreak() { const r = breakRun; breakRun = null; r?.stop(); }
export async function playBreak({ voices, cues }: Schedule, onNote: (i: number) => void, onDone: () => void) {
  stopBreak();
  const c = context(), live = new Set<AudioBufferSourceNode>(), timers: ReturnType<typeof setTimeout>[] = [];
  let master: GainNode | null = null, pump: ReturnType<typeof setInterval> | null = null;
  const me: BreakRun = {
    stop: () => {
      timers.forEach(clearTimeout); if (pump) clearInterval(pump);
      if (master) { const m = master; m.gain.setTargetAtTime(0, c.currentTime, 0.03); setTimeout(() => unplug(m), 400); }
      live.forEach(s => { try { s.stop(c.currentTime + 0.15); } catch { /* already stopped */ } });
    },
  };
  breakRun = me;
  const bufs: Record<string, { buf: AudioBuffer; rate: number }> = {}, kindOf = (v: Voice): Kind => v.kind ?? 'banjo', id = (v: Voice) => `${kindOf(v)}:${v.midi}`;
  try {
    await Promise.all([...new Map(voices.map(v => [id(v), v])).values()].map(async v => { bufs[id(v)] = { buf: await loadSample(kindOf(v), v.midi), rate: sampleFor(kindOf(v), v.midi).rate }; }));
  } catch { if (breakRun === me) { breakRun = null; onDone(); } return; }
  if (breakRun !== me) return;
  const out1 = out(0.9); master = out1;
  const t0 = c.currentTime + 0.12, queue = [...voices].sort((a, b) => a.at - b.at);
  const play1 = (v: Voice) => {
    const { buf, rate } = bufs[id(v)], src = c.createBufferSource(), g = c.createGain(), t = t0 + v.at;
    src.buffer = buf; src.playbackRate.value = rate;
    src.detune.setValueAtTime(0, t);
    for (const p of v.pitch) {
      if (p.glide) src.detune.linearRampToValueAtTime(p.cents, t + p.t);
      else src.detune.setValueAtTime(p.cents, t + p.t);
    }
    g.gain.setValueAtTime(v.kind === 'guitar' ? 0.5 : 0.9, t); g.gain.setTargetAtTime(0, t + v.ring, 0.03); // guitar backing sits under the banjo
    src.connect(g); g.connect(out1);
    src.onEnded = () => { live.delete(src); unplug(src, g); };
    src.start(t); src.stop(t + v.ring + 0.3);
    live.add(src);
  };
  let next = 0;
  const fill = () => { if (breakRun !== me) return; while (next < queue.length && t0 + queue[next].at < c.currentTime + LOOKAHEAD) play1(queue[next++]); };
  fill(); pump = setInterval(fill, 100);
  for (const q of cues) timers.push(setTimeout(() => { if (breakRun === me) { mark(); onNote(q.i); } }, Math.max(0, (t0 + q.at - c.currentTime) * 1000)));
  const last = voices.reduce((a, v) => Math.max(a, v.at + v.ring), 0);
  timers.push(setTimeout(() => { if (pump) clearInterval(pump); setTimeout(() => unplug(out1), 500); if (breakRun === me) { breakRun = null; onDone(); } }, (t0 - c.currentTime + last) * 1000));
}
