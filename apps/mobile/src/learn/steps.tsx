// Guided-lesson step mechanics, ported from the prototype. Each step is a small object: init / done / marks / coach / tap,
// plus optional top/extra UI. Steps mutate their lesson state (L) and the screen re-renders. Nothing is scored or gated.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { Mark } from './Board';
import type { CoachKind } from './ui';
import { Btn, Picky } from './ui';
import { C, DEGC, degText } from './theme';
import { KnownBtn, LearnedLabel, NotesArrow, RecipeBar, Row, ScaleStrip, TaskCards, type Task } from './widgets';
import { cheer } from './ui';
import {
  MAJOR, MAX_FRET, NUMW, STEPS, alias, at, chordDef, chordState, fretsOf, listPick, nameAt, nameChord, nudge, orList, ord, pitch, sharp, spell, stretchMsg,
  type Pick, type Pos,
} from './music';

export type LState = Record<string, any> & { step: number; p: number; s: number | null; f: number | null; msg: string | null; hint: boolean; pick?: Pick };
export type Scr = {
  update(): void; strum(list: Pos[]): void; seq(list: Pos[], ms?: number): Promise<boolean>; scrollToFret(f: number, force?: boolean): void;
  x(v: string): void; info(id: string): void; known(root: string, q: 'maj' | 'min'): void; alive(): boolean;
};
export type CoachOut = [CoachKind, string, boolean?];
// go/goLabel: an extra link that opens a full screen (by route id) instead of a sheet.
export type NameIt = string | { info?: boolean; body: string; more?: string; moreLabel?: string; go?: string; goLabel?: string; head?: string } | null;
export type Step = Record<string, any> & {
  t: string; head: string; why: string;
  banjo?: { text: string; strum?: boolean; replay?: Pos[] | null | ((L: LState) => Pos[]) };
  piano?: boolean; pianoS?: number; pianoFrom?: number; hl?: (L: LState) => number | null; noSel?: boolean; neckL?: number; quietBanjo?: boolean;
  init?(L: LState): void; done(L: LState): boolean; marks(L: LState): Mark[]; coach(L: LState): CoachOut; tap(L: LState, s: number, f: number): string | null;
  scroll?(L: LState): number | null; hintFret?(L: LState): number | null | undefined;
  top?(L: LState, scr: Scr): ReactNode; extra?(L: LState, scr: Scr): ReactNode; caption?(L: LState): string;
  nameIt?(L: LState): NameIt; x?(L: LState, v: string, scr: Scr): void; afterTap?(L: LState, scr: Scr): void; onDone?(L: LState, scr: Scr): void;
};
export type Lesson = {
  state: string; chapter: string; minutes: number; use5?: boolean; explore?: string; exploreSub?: string; why: string; outcomes: string[];
  recap: [string, string][]; bridge: string; on5?: /* what a 5th-string tap says when the lesson works on the long strings */ string; songs?: { label: string; list: { info: string; title: string; sub: string }[] }; steps: Step[];
};

// Gives step methods a typed `this` and L, while builders pass extra fields through.
const mk = (x: Partial<Step> & Record<string, any> & ThisType<Step>) => x as Step;
export const tgt = (s: number, f: number): Mark => ({ s, f, target: true });
export const dot = (s: number, f: number, label: string, fill: string = C.navy, text?: string): Mark => ({ s, f, label, fill, text });
export const degDot = (s: number, f: number, lab: string, k: number) => dot(s, f, lab, DEGC[k], degText(k));
export const ghost = (s: number, f: number, fill: string): Mark => ({ s, f, fill, ghost: true });
const noteCard = (note: string, sub: string, doneSub: string): Task => ({ title: `Find <em>${sharp(note)}</em>`, sub, doneTitle: `${sharp(note)} found`, doneSub });
export const play = (scr: Scr, v: string, title: string, disabled = false) => <Btn small play title={title} playKey={`${v}|${title}`} disabled={disabled} onPress={() => scr.x(v)} />;
export const playChordBtn = (scr: Scr, enabled: boolean) => <Btn small play title="Play your chord" style={{ marginTop: 10, flex: 0, minHeight: 44 }} disabled={!enabled} onPress={() => scr.x('strum')} />;

// Tap pulsing targets in order. targets: [s, f, coach line shown after this one is tapped]
export function seqStep(o: Record<string, any>): Step {
  return mk({
    ...o,
    init(L) { L.s = o.s0 ?? null; L.f = o.f0 ?? null; L.found = []; },
    done(L) { return L.p >= o.targets.length; },
    marks(L) {
      const m: Mark[] = o.keep ? o.targets.slice(0, L.p).map(([s, f]: Pos) => (o.dot ? o.dot(s, f) : dot(s, f, nameAt(s, f)))) : [];
      if (L.p < o.targets.length) m.push(tgt(o.targets[L.p][0], o.targets[L.p][1]));
      return (o.more ? o.more(L) : []).concat(m);
    },
    scroll(L) { const t = o.targets[L.p]; return t ? t[1] : null; },
    coach(L) { return this.done(L) ? ['good', typeof o.doneMsg === 'function' ? o.doneMsg(L) : o.doneMsg] : ['todo', L.p === 0 ? o.first : o.targets[L.p - 1][2]]; },
    tap(L, s, f) {
      const t = o.targets[L.p]; if (!t) return null;
      if (s === t[0] && f === t[1]) { L.p++; return null; }
      return o.wrong ? o.wrong(L, s, f, t) : `That's ${alias(pitch(s, f).name)}. Look for the pulsing circle on the ${ord(t[0])} string.`;
    },
  });
}

// Find named notes with no target shown (Hint reveals it). prompts: {s, note, f (hint fret), say}
export function findStep(o: Record<string, any>): Step {
  return mk({
    piano: true, ...o,
    init(L) { L.s = o.s0 ?? null; L.f = null; L.found = []; },
    done(L) { return L.p >= o.prompts.length; },
    marks(L) {
      const m: Mark[] = o.keep ? L.found.map(([s, f]: Pos) => (o.dot ? o.dot(s, f) : dot(s, f, nameAt(s, f)))) : [];
      const q = o.prompts[L.p]; if (q && L.hint) m.push(tgt(q.s, q.f)); return m;
    },
    hintFret(L) { return o.prompts[L.p]?.f; },
    coach(L) {
      if (this.done(L)) return ['good', typeof o.doneMsg === 'function' ? o.doneMsg(L) : o.doneMsg];
      const q = o.prompts[L.p], prev = o.prompts[L.p - 1];
      if (o.tasks) return ['todo', prev ? `Yes, that's ${sharp(prev.note)}. On to the next one.` : `Count up from the open ${pitch(q.s, 0).name}, then tap the fret.`, true];
      return ['todo', (prev ? `Yes, that's ${sharp(prev.note)}. ` : '') + (q.say || `Find ${sharp(q.note)} on the ${ord(q.s)} string.`), true];
    },
    top: o.tasks ? (L: LState) => <TaskCards p={L.p} cards={o.prompts.map((q: any, i: number) => { const f = L.found[i]; return noteCard(q.note, `on the ${ord(q.s)} string`, f ? at(q.s, f[1]) : ''); })} /> : undefined,
    tap(L, s, f) {
      const q = o.prompts[L.p]; if (!q) return null;
      if (s === q.s && pitch(s, f).name === q.note) { L.found.push([s, f]); L.p++; L.hint = false; return null; }
      if (s !== q.s) return `That's on the ${ord(s)} string. Look on the ${ord(q.s)} string${q.s === 1 ? ' (top line)' : ''}.`;
      return nudge(s, f, q.note);
    },
  });
}
export const taskTop = (L: LState, prompts: { s: number; note: string; f: number }[]) =>
  <TaskCards p={L.p} cards={prompts.map(q => noteCard(q.note, `on the ${ord(q.s)} string`, at(q.s, q.f)))} />;

// Follow W–W–H–W–W–W–H up one string from a starting fret
export function recipeStep(o: Record<string, any>): Step {
  const fr = STEPS.reduce((a, x) => [...a, a[a.length - 1] + x], [o.start as number]), s = o.string as number;
  return mk({
    ...o, piano: true, pianoS: s, pianoFrom: pitch(s, o.start).midi, hl: () => s, noSel: false,
    init(L) { L.s = s; L.f = o.start; L.p = 1; },
    done(L) { return L.p >= 8; },
    marks(L) {
      const m: Mark[] = fr.slice(0, L.p).map((f, i) => dot(s, f, nameAt(s, f), i % 7 === 0 ? C.rust : C.forest));
      if (!this.done(L) && (o.showTarget || L.hint)) m.push(tgt(s, fr[L.p])); return m;
    },
    scroll(L) { return this.done(L) ? null : fr[L.p]; },
    hintFret(L) { return fr[L.p]; },
    extra(L) { return <RecipeBar fr={fr} cur={-1} built={L.p} done={this.done(L)} labels={i => (i < L.p ? nameAt(s, fr[i]) : '?')} />; },
    coach(L) {
      if (this.done(L)) return ['good', o.doneMsg];
      const wh = STEPS[L.p - 1] === 2;
      return ['todo', `${L.p === 1 ? `Start on ${nameAt(s, o.start)}. ` : `${nameAt(s, fr[L.p - 1])}. `}Next: a ${wh ? 'whole' : 'half'} step, ${wh ? 'two frets' : 'one fret'} up.`, !o.showTarget];
    },
    tap(L, x, f) {
      if (this.done(L)) return null;
      if (x !== s) return `Stay on the ${ord(s)} string for this scale.`;
      if (f === fr[L.p]) { L.p++; L.hint = false; return null; }
      const wv = STEPS[L.p - 1], d = f - fr[L.p - 1];
      return `That's ${d} fret${Math.abs(d) === 1 ? '' : 's'} from ${nameAt(s, fr[L.p - 1])}. A ${wv === 2 ? 'whole' : 'half'} step is ${wv === 2 ? 'two frets' : 'one fret'}.`;
    },
  });
}

// The chord's own major scale, with 1, 3 and 5 lit. Minor shows the 3 dropping one fret.
export function ChordScaleStrip({ root, q }: { root: string; q: 'maj' | 'min' }) {
  const CD = chordDef(root, q);
  return <View>
    <LearnedLabel text={`${spell(root, root)} major scale · ${q === 'min' ? `${CD.name} uses 1, ♭3 and 5` : 'the chord uses 1, 3 and 5'}`} />
    <ScaleStrip size="mini" style={{ marginBottom: q === 'min' ? 8 : 12 }} cells={MAJOR[root].map((n, i) => ({ name: spell(root, n), num: String(i + 1), lit: ([0, 2, 4].includes(i) ? i / 2 : undefined) as 0 | 1 | 2 | undefined }))} />
    {q === 'min' && <NotesArrow from={CD.major3} to={CD.sp[1]} />}
  </View>;
}

// Chord builder: one note per long string, any chord note, wherever it feels comfortable. Tap again to lift.
export function buildStep(o: Record<string, any>): Step {
  const root = o.root as string, q = (o.q || 'maj') as 'maj' | 'min', CD = chordDef(root, q), st = (L: LState) => chordState(L.pick || {}, root, q);
  return mk({
    ...o, noSel: true,
    top() { return <ChordScaleStrip root={root} q={q} />; },
    init(L) { L.s = null; L.f = null; L.pick = {}; },
    done(L) { const c = st(L); return c.degs.length === 3 && !c.bad.length && (!o.allFretted || !c.open.length); },
    marks(L) {
      const c = st(L), m: Mark[] = [], pk = L.pick!;
      if (L.hint) for (const s of [4, 3, 2, 1]) if (!c.good.includes(s)) for (let f = 0; f <= MAX_FRET; f++) { const k = c.t.indexOf(pitch(s, f).name); if (k >= 0 && !(o.allFretted && f === 0)) m.push(ghost(s, f, DEGC[k])); }
      for (const [s, f] of listPick(pk)) { const k = c.t.indexOf(pitch(s, f).name); m.push(k < 0 ? dot(s, f, nameAt(s, f), C.grey) : degDot(s, f, CD.lab[k], k)); }
      return m;
    },
    hintFret(L) { const c = st(L), s = [4, 3, 2, 1].find(s => !c.good.includes(s)); return s ? Math.min(...c.t.flatMap(n => fretsOf(s, n)).filter(f => f > 0)) : null; },
    extra(L, scr) {
      const c = st(L), n = c.good.length + c.bad.length;
      return <>{playChordBtn(scr, n > 0)}
        {!this.done(L) && <Text style={{ marginTop: 6, marginHorizontal: 4, fontSize: 14.5, color: C.ink2, textAlign: 'center' }}>Fill any 3 strings with {CD.lab.join(', ').replace(/, (?=[^,]*$)/, ' and ')}. A fourth string is optional.</Text>}
        {o.toolkit !== false && <KnownBtn onPress={() => scr.known(root, q)} />}</>;
    },
    x(L, v, scr) { if (v === 'strum') scr.strum(listPick(L.pick)); },
    coach(L) {
      const c = st(L), names = CD.sp;
      if (this.done(L)) {
        const dbl = c.counts.findIndex(n => n > 1);
        const three = c.good.length < 4 && !o.noThree ? (o.explainThree ? ` Three strings make a whole ${root} chord. A fourth is optional. On your banjo, mute any string you don't fret.` : ' Three strings is enough; mute the one you don\'t use.') : '';
        return ['good', o.doneMsg(L, c, names, dbl) + three + stretchMsg(c.span)];
      }
      if (!c.good.length && !c.bad.length) return ['todo', o.first, true];
      if (o.allFretted && c.open.length) return ['todo', `No open strings this time: the ${c.open.map(ord).join(' and ')} ${c.open.length > 1 ? 'are' : 'is'} open.`, true];
      if (c.bad.length) return ['todo', `${c.bad.map(s => `${alias(pitch(s, L.pick![s]!).name)} on the ${ord(s)} string`).join(' and ')} ${c.bad.length > 1 ? 'aren\'t' : 'isn\'t'} in ${CD.name}. Move it or lift it.`, true];
      const miss = [0, 1, 2].filter(k => !c.degs.includes(k)), free = [4, 3, 2, 1].filter(s => L.pick![s] == null);
      return ['todo', `${c.degs.length ? `You have the ${c.degs.map(k => `${CD.lab[k]} (${names[k]})`).join(' and ')}. ` : ''}Still need the ${miss.map(k => `${CD.lab[k]} (${names[k]})`).join(' and ')}${free.length ? `, on the ${orList(free.map(ord))} string` : ''}.`, true];
    },
    tap(L, s, f) {
      const pk = L.pick!;
      if (pk[s] === f) { delete pk[s]; return `Lifted your finger off the ${ord(s)} string.`; }
      pk[s] = f; L.hint = false;
      const n = pitch(s, f).name;
      if (q === 'min' && n === MAJOR[root][2]) return `${CD.major3} is the major 3. For ${CD.name}, go one fret lower: ${CD.sp[1]}.`;
      if (!CD.t.includes(n)) return `${alias(n)} isn't in ${CD.name}. Count up from the open ${pitch(s, 0).name} to find ${CD.sp.join(', ')}.`;
      return null;
    },
  });
}

// "Your turn": build anything, one note per string; the app names the chord.
export function anyChordStep(): Step {
  const info = (L: LState) => { const l = listPick(L.pick), names = l.map(([s, f]) => pitch(s, f).name), ch = nameChord(names); return { l, names, ch, distinct: new Set(names).size }; };
  return {
    t: 'Your turn', head: 'Your turn: build any chord', noSel: true,
    why: 'Build any chord you like on your banjo, one note per string. Tap it here and find out what you made.',
    banjo: { text: 'Play the chord you built, then try building a different one. Can you make one the app hasn\'t named yet?', strum: true },
    init(L) { L.s = null; L.f = null; L.pick = {}; L.hint = false; },
    done(L) { const { l, ch } = info(L); return l.length >= 3 && !!ch; },
    marks(L) { const { l, ch } = info(L); return l.map(([s, f]) => { const n = pitch(s, f).name, k = ch ? ch.t.indexOf(n) : -1; return k < 0 ? dot(s, f, sharp(n)) : degDot(s, f, ch!.q === 'maj' ? ch!.lab[k] : ch!.sp[k], k); }); },
    extra(L, scr) { const { l, ch } = info(L); return <>{playChordBtn(scr, l.length > 0)}<KnownBtn onPress={() => scr.known(ch ? ch.root : 'G', ch && ch.q !== 'dim' ? ch.q : 'maj')} /></>; },
    x(L, v, scr) { if (v === 'strum') scr.strum(info(L).l); },
    coach(L) {
      const { l, ch, distinct, names } = info(L), fr = l.map(([, f]) => f).filter(f => f > 0), span = fr.length ? Math.max(...fr) - Math.min(...fr) : 0;
      if (!l.length) return ['todo', 'Tap the notes of your chord, one per string, on at least three strings.'];
      if (l.length < 3) return ['todo', `${[...new Set(names)].map(sharp).join(' and ')} so far. Add notes on at least three strings.`];
      if (ch) return ['good', (ch.q === 'maj' ? `Hey, you just built the ${ch.label} chord! ${ch.sp[0]}, ${ch.sp[1]} and ${ch.sp[2]} are its 1, 3 and 5.`
        : ch.q === 'min' ? `That's ${ch.label}! Its 3 is one fret lower than in ${ch.sp[0]} major. Minor chords are next.`
          : `That's ${ch.label}! It has a tense, unsettled sound. You'll find out what makes it in Chords From the Scale.`) + stretchMsg(span)];
      if (distinct < 3) return ['todo', `Only ${NUMW[distinct]} different note${distinct > 1 ? 's' : ''} so far. A chord needs three different notes.`];
      return ['todo', 'That\'s not a major or minor chord, so I can\'t name it yet. Try moving one note.'];
    },
    tap(L, s, f) { const pk = L.pick!; if (pk[s] === f) delete pk[s]; else pk[s] = f; return null; },
  };
}

// Guided flip: build a major chord, then minor, then the same again elsewhere (or, with spots, every position up the neck).
// Phases (once+spots): 0 build major · 1 flip to minor · 2 compare, then hunt (L.hunting) · 3 all found and flipped.
export function flipStep(root: string, o: Record<string, any> = {}): Step {
  const once = !!o.once, spots: [number[], string][] | null = once ? o.spots || null : null, last = once ? (spots ? 3 : 2) : 4, isDone = (L: LState) => L.ph >= last, an = (n: string) => (/^[AEF]/.test(n) ? 'an' : 'a'),
    MJ = chordDef(root, 'maj'), MN = chordDef(root, 'min'),
    cmp = (L: LState) => once && L.ph >= 2 && !L.hunting,
    hunt = (L: LState) => !!spots && L.ph >= 2 && !!L.hunting,
    curMj = (L: LState) => L.curMaj || L.maj1, curMn = (L: LState) => (spots && L.ph >= 2 ? L.curMin : L.min1),
    qOf = (L: LState): 'maj' | 'min' => (!once ? (L.ph % 2 ? 'min' : 'maj') : hunt(L) ? (L.toFlip != null ? 'min' : 'maj') : L.ph === 0 ? 'maj' : 'min'),
    same = (a: Pick | null, b: Pick | null) => !!a && JSON.stringify(listPick(a)) === JSON.stringify(listPick(b || {})),
    full = (c: ReturnType<typeof chordState>) => c.degs.length === 3 && !c.bad.length,
    spotList = (k: number): Pos[] => spots![k][0].map((f, i) => [4 - i, f]),
    fits = (k: number, pk: Pick | null) => { const l = listPick(pk || {}); return l.length >= 3 && l.every(([s, f]) => spots![k][0][4 - s] === f); },
    octaveOf = (pk: Pick) => { const d: Pick = {}; for (const [s, f] of listPick(pk)) d[s] = f - 12; return spots!.findIndex((_, k) => fits(k, d)); },
    nextSpot = (L: LState) => spots!.findIndex((_, k) => !L.found.includes(k)),
    say = (L: LState) => {
      if (!once) return [`Start by building ${an(MJ.name)} ${MJ.name} chord, anywhere on the neck.`, `Now change it to ${an(MN.name)} ${MN.name} chord.`,
        `Now try ${an(MJ.name)} ${MJ.name} chord somewhere else on the neck.`, 'Flip this one to minor too.',
        `Two ${MN.name} chords in two places. Same move both times: find the 3 and drop it one fret.`][Math.min(L.ph, 4)];
      if (L.ph === 0) return spots ? `Start by building ${an(MJ.name)} ${MJ.name} chord, anywhere between the nut and fret ${Math.max(...spots.flatMap(x => x[0]))}.`
        : `Start by building ${an(MJ.name)} ${MJ.name} chord, anywhere on the neck.`;
      if (L.ph === 1) return `Now move one finger to make it ${MN.name}.`;
      if (!spots) return `That's ${MN.name}. Same chord shape, one note lowered.`;
      if (L.ph >= 3) return `All ${NUMW[spots.length]} spots, from the nut to fret ${Math.max(...spots[spots.length - 1][0])}: ${MJ.name} and ${MN.name} in each one.`;
      if (!L.hunting) return `Compare the two below. Then let's find every ${MJ.name} up the neck, and turn each one minor: tap the first note of your next one.`;
      if (L.toFlip != null) return `Now make this one ${MN.name}.`;
      const n = L.flipped.length; return n ? `${n} of ${spots.length} done. Find the next ${MJ.name} up the neck.` : `Find ${an(MJ.name)} ${MJ.name} in a new spot on the neck.`;
    },
    mid = (pk: Pick) => { const fr = listPick(pk).map(x => x[1]); return (Math.min(...fr) + Math.max(...fr)) / 2; };
  const slotRow = (L: LState, scr: Scr) => <View>
    <Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 0.9, textTransform: 'uppercase', color: C.ink, marginHorizontal: 2, marginBottom: 6 }}>Positions</Text>
    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }} accessibilityLabel="Positions">{spots!.map((_, i) => {
      const p = L.pairs[i], cur = !p && i === L.pairs.length;
      if (p) return <Btn key={i} small style={{ minHeight: 46, backgroundColor: C.forest, borderColor: L.view === i ? C.ink : C.forest, borderWidth: 2, paddingHorizontal: 0 }} onPress={() => scr.x(`slot:${i}`)} title={`Position ${i + 1}`}>
        <View style={{ alignItems: 'center' }}><Text style={{ color: C.white, fontWeight: '800', fontSize: 18.5 }}>{i + 1}</Text><Text style={{ color: C.white, fontSize: 12, fontWeight: '700' }}>{listPick(p.maj).map(x => x[1]).join('-')}</Text></View></Btn>;
      return <View key={i} accessibilityLabel={`Position ${i + 1}${cur ? ', current' : ''}`} style={{ flex: 1, height: 46, borderRadius: 12, borderWidth: 2, borderStyle: cur ? 'solid' : 'dashed', borderColor: cur ? C.ink : '#CBBE9F', backgroundColor: cur ? C.card : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 18.5, fontWeight: '800', color: cur ? C.ink : '#A89C82' }}>{i + 1}</Text></View>;
    })}</View>
  </View>;
  const chordMarks = (pk: Pick, CD: ReturnType<typeof chordDef>, m: Mark[]) => { for (const [s, f] of listPick(pk)) { const k = CD.t.indexOf(pitch(s, f).name); m.push(k < 0 ? dot(s, f, nameAt(s, f), C.grey) : degDot(s, f, CD.lab[k], k)); } return m; };
  return {
    t: o.t || 'Your turn', head: o.head || `Your turn: flip ${root} to minor`, noSel: true,
    why: o.why || 'We\'ll walk you through it one chord at a time. Build each chord on your banjo first, then tap it here.',
    banjo: { text: o.banjo || `Strum ${MJ.name}, then move one finger to make ${MN.name}. Go back and forth until the move feels easy, then try it in your second spot.`, strum: true, replay: (L: LState) => listPick(L.pick) },
    init(L) { Object.assign(L, { s: null, f: null, pick: {}, ph: 0, maj1: null, min1: null, fresh: false, hunting: false, found: [], flipped: [], toFlip: null, just: null, alt: false, curMaj: null, curMin: null, pairs: [], view: null, phPop: 0 }); },
    done: isDone,
    top(L, scr) { return <>{<Picky text={say(L)} pop={L.phPop} />}{o.strip && <ChordScaleStrip root={root} q={qOf(L)} />}{spots && slotRow(L, scr)}</>; },
    marks(L) {
      if (cmp(L) && L.maj1) {
        const a = L.alt, show = a ? L.maj1 : L.pick, other = a ? L.pick : L.maj1, CD = a ? MJ : MN, m: Mark[] = [];
        for (const [s, f] of listPick(other)) if (show[s] !== f) m.push(ghost(s, f, DEGC[1]));
        return chordMarks(show, CD, m);
      }
      if (hunt(L) && (L.just != null || L.showPair) && L.curMaj && L.curMin) {
        const a = L.alt, sh = a ? L.curMaj : L.curMin, ot = a ? L.curMin : L.curMaj, CD = a ? MJ : MN, m: Mark[] = [];
        for (const [s, f] of listPick(ot)) if (sh[s] !== f) m.push(ghost(s, f, DEGC[1]));
        return chordMarks(sh, CD, m);
      }
      if (hunt(L)) {
        const m: Mark[] = [], fl = L.toFlip != null || L.just != null, CD = fl ? MN : MJ;
        for (const k of L.flipped) if (k !== L.just) for (const [s, f] of spotList(k)) m.push(ghost(s, f, C.faint));
        if (L.hint && L.toFlip != null) { for (const [s, f] of listPick(L.pick)) if (pitch(s, f).name === MAJOR[root][2] && f > 0) m.push(ghost(s, f - 1, DEGC[1])); }
        else { const nx = nextSpot(L); if (L.hint && nx >= 0) for (const [s, f] of spotList(nx)) if (L.pick![s] !== f) m.push(ghost(s, f, DEGC[MJ.t.indexOf(pitch(s, f).name)])); }
        return chordMarks(L.pick!, CD, m);
      }
      const q = !once && L.ph === 2 && !L.fresh ? 'min' : qOf(L), CD = q === 'min' ? MN : MJ, c = chordState(L.pick!, root, q), m: Mark[] = [];
      if (!once && L.ph >= 2 && L.maj1 && L.fresh) for (const [s, f] of listPick(L.maj1)) if (L.pick![s] !== f) m.push(ghost(s, f, C.faint));
      if (L.hint && !isDone(L)) for (const s of [4, 3, 2, 1]) if (!c.good.includes(s)) for (let f = 0; f <= MAX_FRET; f++) { const k = c.t.indexOf(pitch(s, f).name); if (k >= 0) m.push(ghost(s, f, DEGC[k])); }
      return chordMarks(L.pick!, CD, m);
    },
    hintFret(L) {
      if (hunt(L)) {
        if (L.toFlip != null) return (Math.min(...spots![L.toFlip][0]) + Math.max(...spots![L.toFlip][0])) / 2;
        const nx = nextSpot(L); if (nx < 0) return null; const fr = spots![nx][0]; return (Math.min(...fr) + Math.max(...fr)) / 2;
      }
      const c = chordState(L.pick!, root, qOf(L)), s = [4, 3, 2, 1].find(s => !c.good.includes(s));
      return s ? Math.min(...c.t.flatMap(n => fretsOf(s, n)).filter(f => f > 0)) : null;
    },
    extra(L, scr) {
      const q = isDone(L) && !spots ? 'min' : qOf(L);
      if (!once) return <>{playChordBtn(scr, listPick(L.pick).length > 0)}<KnownBtn onPress={() => scr.known(root, q)} /></>;
      return <><Row>{play(scr, 'maj', MJ.name, !curMj(L))}{play(scr, 'min', MN.name, !curMn(L))}</Row><KnownBtn onPress={() => scr.known(root, q)} /></>;
    },
    x(L, v, scr) {
      if (v === 'strum') return scr.strum(listPick(L.pick));
      const pair = hunt(L) && L.toFlip == null && L.curMaj && L.curMin, swap = cmp(L) || pair,
        show = (c: Pick) => { if (pair) { L.showPair = true; scr.scrollToFret(mid(c), true); } };
      if (v === 'maj' && curMj(L)) { if (swap) { L.alt = true; show(curMj(L)); scr.update(); } return scr.strum(listPick(curMj(L))); }
      if (v === 'min' && curMn(L)) { if (swap) { L.alt = false; show(curMn(L)); scr.update(); } return scr.strum(listPick(curMn(L))); }
      if (v.startsWith('slot:')) {
        const p = L.pairs[+v.slice(5)]; if (!p) return;
        if (L.toFlip != null) return scr.strum(listPick(p.maj));
        L.curMaj = { ...p.maj }; L.curMin = { ...p.min }; L.view = +v.slice(5);
        if (hunt(L) && L.toFlip == null) { L.showPair = true; L.alt = true; }
        scr.scrollToFret(mid(p.maj), true); scr.update(); return scr.strum(listPick(p.maj));
      }
    },
    coach(L) {
      if (isDone(L)) return ['good', o.doneMsg ? o.doneMsg(L) : `${MN.name}: ${MN.sp.join(', ')}. One finger moved and the whole mood changed. That works for every major chord you can build.`];
      if (cmp(L)) return ['good', (o.flipMsg ? o.flipMsg(L) : `${MN.name}: ${MN.sp.join(', ')}.`) + (spots && !L.found.length ? ` That chord isn't one of the ${NUMW[spots.length]} positions, so slot 1 is still open. Try one of the positions next.` : '')];
      if (!once && L.ph === 2 && !L.fresh) return ['good', `${MN.name}: ${MN.sp.join(', ')}. Now tap the first note of your next ${MJ.name}. Your first one stays faded on the board.`];
      const q = qOf(L), CD = q === 'min' ? MN : MJ, c = chordState(L.pick!, root, q), pk = listPick(L.pick);
      if (hunt(L)) {
        if (L.just != null) return ['good', `${MN.name} at the ${spots![L.just][1]}, frets ${pk.map(x => x[1]).join('-')}. Same move: the 3 dropped one fret. Tap the first note of the next ${MJ.name}.`];
        if (L.toFlip != null) {
          if (!pk.length) return ['todo', `Tap your ${MJ.name} again, then change it to ${MN.name}.`, true];
          if (pk.some(([s, f]) => pitch(s, f).name === MAJOR[root][2])) return ['todo', `Found it: the ${spots![L.toFlip][1]}. Now one note turns it minor. Which one, and which way does it move?`, true];
        } else if (full(c) && pk.length >= 3) {
          if (L.found.some((k: number) => fits(k, L.pick!))) return ['todo', 'You already found that one. Try another spot up the neck.', true];
          const oc = octaveOf(L.pick!), hi = Math.max(...spots!.flatMap(x => x[0]));
          if (oc >= 0) return ['todo', `That's ${MJ.name}: the ${spots![oc][1]}, 12 frets higher. Past fret 12 the neck repeats. Look between the nut and fret ${hi}.`, true];
          return ['todo', `That's ${MJ.name}, but not one of the ${NUMW[spots!.length]} positions. Look between the nut and fret ${hi}, fingers within three or four frets.`, true];
        }
      }
      if (!pk.length) return ['todo', `Tap the ${orList(CD.sp)} you found on each string.`, true];
      if (q === 'min' && pk.some(([s, f]) => pitch(s, f).name === MAJOR[root][2])) return ['todo', 'One note turns major into minor. Which one, and which way does it move?', true];
      if (c.bad.length) return ['todo', `${c.bad.map(s => `${alias(pitch(s, L.pick![s]!).name)} on the ${ord(s)} string`).join(' and ')} ${c.bad.length > 1 ? 'aren\'t' : 'isn\'t'} in ${CD.name}. Move it or lift it.`, true];
      if (!once && L.ph === 2 && full(c) && same(L.pick!, L.maj1)) return ['todo', `That's the same spot as your first ${MJ.name}. Try a different place on the neck.`, true];
      const miss = [0, 1, 2].filter(k => !c.degs.includes(k)), free = [4, 3, 2, 1].filter(s => L.pick![s] == null);
      return ['todo', `${c.degs.length ? `You have the ${c.degs.map(k => `${CD.lab[k]} (${CD.sp[k]})`).join(' and ')}. ` : ''}Still need the ${miss.map(k => `${CD.lab[k]} (${CD.sp[k]})`).join(' and ')}${free.length ? `, on the ${orList(free.map(ord))} string` : ''}.`, true];
    },
    tap(L, s, f) {
      L.hint = false; L.alt = false; L.showPair = false;
      if (!once && L.ph === 2 && !L.fresh) { L.pick = {}; L.fresh = true; }
      if (spots && L.ph === 2 && !L.hunting) { L.hunting = true; L.pick = {}; }
      if (hunt(L) && L.just != null) { L.pick = {}; L.just = null; }
      const pk = L.pick!;
      if (pk[s] === f) delete pk[s]; else pk[s] = f;
      if (isDone(L)) return null;
      const q = qOf(L), c = chordState(pk, root, q);
      const popPhase = () => { L.phPop = (L.phPop || 0) + 1; };
      if (hunt(L)) {
        if (L.toFlip != null) {
          if (full(c)) {
            const k = L.toFlip; L.curMin = { ...pk }; L.flipped.push(k); L.pairs.push({ k, maj: { ...L.curMaj }, min: { ...L.curMin } }); L.view = L.pairs.length - 1;
            L.cheer = L.pairs.length >= spots!.length ? `All ${NUMW[spots!.length]} positions done!` : `Position ${L.pairs.length} done!`;
            L.toFlip = null; L.just = k; popPhase(); L.strumNext = listPick(pk); if (L.flipped.length >= spots!.length) L.ph = 3; return null;
          }
          const n = pitch(s, f).name; if (pk[s] === f && !MN.t.includes(n) && n !== MAJOR[root][2]) return `${alias(n)} isn't in ${MN.name}. Count up from the open ${pitch(s, 0).name} to find ${MN.sp.join(', ')}.`;
          return null;
        }
        if (full(c)) {
          const k = spots!.findIndex((_, k) => !L.found.includes(k) && fits(k, pk));
          if (k >= 0) { L.cheer = `Found one: ${MJ.name} at frets ${listPick(pk).map(x => x[1]).join('-')}!`; L.found.push(k); L.curMaj = { ...pk }; L.curMin = null; L.view = null; L.toFlip = k; popPhase(); L.strumNext = listPick(pk); return null; }
        }
        const n = pitch(s, f).name; if (pk[s] === f && !MJ.t.includes(n)) return `${alias(n)} isn't in ${MJ.name}. Count up from the open ${pitch(s, 0).name} to find ${MJ.sp.join(', ')}.`;
        return null;
      }
      if (full(c) && !(!once && L.ph === 2 && same(pk, L.maj1))) {
        L.cheer = q === 'maj' ? `Awesome, that's ${MJ.name}!` : `Nice, that's ${MN.name}!`;
        if (L.ph === 0) L.maj1 = { ...pk };
        if (!once && L.ph === 2) L.fresh = true;
        if (once && L.ph === 1) {
          L.min1 = { ...pk }; L.curMaj = { ...L.maj1 }; L.curMin = { ...pk }; L.pairs = []; L.view = null; L.hunting = false;
          L.found = spots ? spots.map((_, k) => k).filter(k => fits(k, L.maj1)) : []; L.flipped = [...L.found];
          if (L.found.length) { L.pairs.push({ k: L.found[0], maj: { ...L.maj1 }, min: { ...pk } }); L.view = 0; }
        }
        L.ph++; popPhase(); L.strumNext = listPick(pk); if (!once && L.ph === 2) L.fresh = false; return null;
      }
      const n = pitch(s, f).name, CD = q === 'min' ? MN : MJ;
      if (pk[s] === f && !CD.t.includes(n) && !(q === 'min' && n === MAJOR[root][2])) return `${alias(n)} isn't in ${CD.name}. Count up from the open ${pitch(s, 0).name} to find ${CD.sp.join(', ')}.`;
      return null;
    },
    afterTap(L, scr) {
      if (L.cheer) { cheer(L.cheer); L.cheer = null; }
      if (L.strumNext) { const l = L.strumNext; L.strumNext = null; setTimeout(() => scr.strum(l), 350); }
    },
  };
}
