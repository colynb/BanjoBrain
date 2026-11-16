// Free-play pages: same header and parts as the lessons, nothing to finish.
import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { C } from './theme';
import { Board, Piano, type BoardHandle, type Mark } from './Board';
import { Btn, Coach, Display, Draft, Picky, Press, cheer, toast, type CoachKind } from './ui';
import { Bar, Header, NavLabel, OnBanjo, type Nav } from './chrome';
import { CH, chapterIndex } from './chapters';
import { S, saveLearn } from './store';
import { BAR, NOTE_GAP, ROLL_GAP, downUp, play, seqCancel, seqCurrent, seqNext, stopBacking, strumNotes, wait } from './audio';
import { MAJOR, MAX_FRET, NAMES, PC, SHAPES, STEPS, TUNING, alias, flat, listPick, nameChord, nudge, ord, pitch, sharp, spell, spellIn, type Pick, type Pos } from './music';
import { dot } from './steps';
import { RecipeBar, Row } from './widgets';
import { showScale } from './sheets';
import { l } from './LessonScreen';

function Shell({ id, head, why, nav, children }: { id: string; head: string; why: string; nav: Nav; children: ReactNode }) {
  const c = CH.find(c => c.id === id)!, next = CH[chapterIndex(id) + 1];
  useEffect(() => () => { seqCancel(); stopBacking(); }, []);
  return <View style={{ flex: 1 }}>
    <Header bg={c.bg} onBack={nav.pop} info={id} center={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><NavLabel sm>{c.title}</NavLabel><View style={[x.tag, c.bg === C.mustard && { backgroundColor: C.ink }]}><Text style={[x.tagText, c.bg === C.mustard && { color: C.mustard }]}>Explore</Text></View></View>} />
    <ScrollView style={{ flex: 1 }} contentContainerStyle={l.body} showsVerticalScrollIndicator={false}>
      <Text style={l.steplbl}>Free play</Text>
      <Display style={{ marginHorizontal: 2, marginBottom: 6 }}>{head}</Display>
      <Text style={l.why}>{why}</Text>
      {children}
      <Draft />
    </ScrollView>
    <Bar><Btn title="Back" onPress={nav.pop} style={{ flex: 0.38 }} />{next ? <Btn kind="primary" title="Next chapter" onPress={() => nav.go(next.id)} /> : <Btn kind="primary" title="Done" onPress={nav.home} />}</Bar>
  </View>;
}
const useForce = () => useReducer((n: number) => n + 1, 0)[1];
const mids = (l: Pos[]) => l.map(([s, f]) => pitch(s, f).midi);
const Muted = ({ children }: { children: ReactNode }) => <Text style={{ marginTop: 10, marginHorizontal: 2, fontSize: 17, lineHeight: 24, color: C.ink2 }}>{children}</Text>;
const ScaleLink = ({ rootN, sp0, q, label }: { rootN: string; sp0: string; q: 'maj' | 'min' | '7'; label: string }) =>
  <Press role="link" onPress={() => showScale(rootN, sp0, q, label)} style={{ marginTop: 10 }}><Text style={{ color: C.rust, fontWeight: '800', fontSize: 16 }}>See the {sp0} major scale ›</Text></Press>;

// Playback styles for the chord free-play pages: a strum, or a one-bar banjo roll over the chord. Draft patterns.
const ROLLS: Record<string, number[]> = { fwd: [3, 2, 1, 5, 2, 1, 5, 1], bwd: [1, 2, 3, 1, 2, 5, 1, 2], fr: [3, 2, 1, 5, 1, 2, 3, 1], foggy: [2, 1, 5, 1, 3, 1, 5, 1] };
const PSTYLES: [string, string][] = [['strum', 'Strum'], ['fwd', 'Forward roll'], ['bwd', 'Backward roll'], ['fr', 'Forward-reverse'], ['foggy', 'Foggy Mountain']];
function playChord(list: Pos[], seq?: boolean) {
  const st = S.playStyle || 'strum'; if (!list.length) return;
  if (st === 'strum') return seq ? downUp(mids(list)) : void strumNotes(mids(list), 60);
  // A string the chord doesn't use rings open if that note is in the chord; otherwise it borrows from the nearest used string.
  const pcs = new Set(list.map(([s, f]) => pitch(s, f).name));
  const at = (s: number) => {
    if (s === 5) return pitch(5, TUNING[5].start).midi;
    const own = list.find(x => x[0] === s); if (own) return pitch(s, own[1]).midi;
    if (pcs.has(pitch(s, 0).name)) return pitch(s, 0).midi;
    const near = list.reduce((a, x) => (Math.abs(x[0] - s) < Math.abs(a[0] - s) ? x : a)); return pitch(near[0], near[1]).midi;
  };
  void strumNotes(ROLLS[st].map(at), ROLL_GAP);
}
function StyleBar({ onPick }: { onPick: () => void }) {
  const [on, setOn] = useState(S.playStyle || 'strum');
  return <View style={x.pstyle}><Text style={x.psL}>Play as</Text>{PSTYLES.map(([k, n]) => <Press key={k} selected={on === k} onPress={() => { S.playStyle = k; setOn(k); saveLearn(); onPick(); }} style={[x.pchip, on === k && { backgroundColor: C.ink, borderColor: C.ink }]}><Text style={{ fontWeight: '700', fontSize: 15, color: on === k ? C.white : C.ink }}>{n}</Text></Press>)}</View>;
}
const muteToast = () => toast('The 5th string is muted on this page');

// ---------- Find any note ----------
export function NotesX({ nav }: { nav: Nav }) {
  const force = useForce(), board = useRef<BoardHandle>(null), N = S.notes, [tk, setTk] = useState(0);
  const locs = () => { const out: { s: number; f: number }[] = []; for (let s = 1; s <= 5; s++) for (let f = TUNING[s].start; f <= MAX_FRET; f++) if (pitch(s, f).name === N.note) out.push({ s, f }); return out; };
  const ls = locs(), marks: Mark[] = N.reveal ? ls.map(p => ({ ...p, label: sharp(N.note), fill: C.navy })) : [];
  let kind: CoachKind, text: string;
  if (N.tap) {
    const nn = pitch(N.tap.s, N.tap.f).name, hit = nn === N.note, where = `${ord(N.tap.s)} string, ${N.tap.f ? `fret ${N.tap.f}` : 'open'}`;
    marks.push({ ...N.tap, label: sharp(nn), fill: hit ? C.forest : C.rust, ring: true });
    [kind, text] = hit ? ['good', `Yes, that's ${alias(N.note)}: ${where}.`] : N.reveal ? ['try', `That's ${alias(nn)} (${where}).`] : ['try', nudge(N.tap.s, N.tap.f, N.note)];
  } else [kind, text] = N.reveal ? ['todo', `${alias(N.note)} lives in ${ls.length} places${ls.some(p => p.s === 5) ? ', including the 5th string' : ''}. Tap any of them to hear it.`] : ['todo', `Hidden. Tap where you think ${alias(N.note)} is.`];
  const pick = (n: string) => { N.note = n; N.tap = null; force(); const lo = locs().sort((a, b) => a.f - b.f)[0]; if (lo) { void play('banjo', pitch(lo.s, lo.f).midi); if (N.reveal) board.current?.scrollToFret(lo.f); } };
  return <Shell id="notes" nav={nav} head="Find any note" why="Pick a note below to see everywhere it lives. Tap the neck to hear any note.">
    <Board ref={board} marks={marks} onTap={(s, f) => { N.tap = { s, f }; void play('banjo', pitch(s, f).midi); setTk(k => k + 1); force(); }} tapKey={tk} />
    <View style={x.pickhead}><Text style={x.sect}>Pick a note</Text><Press onPress={() => { N.reveal = !N.reveal; N.tap = null; force(); }} selected={N.reveal} style={[x.toggle, N.reveal && x.toggleOn]}><Text style={{ fontWeight: '700', fontSize: 14.5, color: N.reveal ? C.white : C.ink }}>Show all</Text></Press></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 14 }} style={{ marginHorizontal: -14 }}>
      {['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'].map(n => <Press key={n} onPress={() => pick(n)} selected={N.note === n} label={alias(n)} style={[x.nb, N.note === n && { backgroundColor: C.navy, borderColor: C.navy }]}>
        <Text style={{ fontWeight: '800', fontSize: n.includes('#') ? 15 : 20, color: N.note === n ? C.white : C.ink }}>{sharp(n)}</Text>
        {n.includes('#') && <Text style={{ fontSize: 14, fontWeight: '700', color: N.note === n ? C.white : C.ink }}>{flat(n)}</Text>}</Press>)}
    </ScrollView>
    <Coach kind={kind} text={text} stepKey="notesX" />
  </Shell>;
}

// ---------- Build any major scale ----------
export function ScalesX({ nav }: { nav: Nav }) {
  const force = useForce(), board = useRef<BoardHandle>(null), Sc = S.scales, [tk, setTk] = useState(0);
  const str = () => ({ D: 4, B: 2, C: 2, E: 1 } as Record<string, number>)[Sc.root] || 3;
  const frets = () => { const s = str(), st = (PC(Sc.root) - PC(pitch(s, 0).name) + 12) % 12; return STEPS.reduce((a, x) => [...a, a[a.length - 1] + x], [st]); };
  const names = () => [...MAJOR[Sc.root], Sc.root].map(n => spell(Sc.root, n));
  useEffect(() => { Object.assign(Sc, { p: 1, cur: -1, tap: null, msg: null }); force(); }, []);
  const fr = frets(), S3 = str(), nm = names(), p = Sc.p ?? 8, lab = (i: number) => (i >= p ? '?' : Sc.labels === 'num' ? String(i % 7 + 1) : nm[i]);
  const hit = (i: number) => { if (i >= (Sc.p ?? 8)) return; Sc.cur = i; Sc.tap = null; const f = frets()[i]; setTk(k => k + 1); force(); board.current?.scrollToFret(f); void play('banjo', pitch(str(), f).midi); };
  const playAll = async () => { const t = seqNext(); for (let i = 0; i < 8; i++) { if (t !== seqCurrent()) return; hit(i); await wait(NOTE_GAP); } };
  const setRoot = (r: string) => { seqCancel(); Object.assign(Sc, { root: r, cur: -1, tap: null, p: 1, msg: null }); force(); setTimeout(() => board.current?.scrollFretToLeft(frets()[0]), 50); void play('banjo', pitch(str(), frets()[0]).midi); };
  const fret = (s: number, f: number) => {
    if (p < 8) {
      if (s === 5) return muteToast(); Sc.tap = null;
      if (s === S3 && f === fr[p]) {
        Sc.p++; Sc.msg = null; hit(p);
        if (Sc.p === 8) { cheer(`That's ${Sc.root} major!`); const t = seqCurrent(); setTimeout(() => { if (t === seqCurrent()) void playAll(); }, 700); }
        return;
      }
      if (s === S3 && fr.slice(0, p).includes(f)) return hit(fr.indexOf(f));
      void play('banjo', pitch(s, f).midi); const wv = STEPS[p - 1] === 2;
      Sc.msg = s === S3 ? `That's ${alias(pitch(s, f).name)}. From ${nm[p - 1]}, the recipe needs a ${wv ? 'whole step: skip a fret' : 'half step: the very next fret'}.` : `Build ${Sc.root} major on the ${ord(S3)} string.`;
      return force();
    }
    if (s === S3 && fr.includes(f)) return hit(fr.indexOf(f));
    if (s === 5) return muteToast();
    Sc.tap = { s, f }; Sc.cur = -1; setTk(k => k + 1); force(); void play('banjo', pitch(s, f).midi);
  };
  const marks: Mark[] = fr.slice(0, p).map((f, i) => ({ s: S3, f, label: lab(i), fill: i % 7 === 0 ? C.rust : C.forest, r: Sc.cur === i ? 16 : 13, ring: Sc.cur === i }));
  if (Sc.tap && !(Sc.tap.s === S3 && fr.includes(Sc.tap.f))) marks.push({ ...Sc.tap, label: sharp(pitch(Sc.tap.s, Sc.tap.f).name), fill: C.ink, ring: true });
  const rm = pitch(S3, fr[0]).midi, sel = Sc.cur >= 0 ? pitch(S3, fr[Sc.cur]).midi : Sc.tap ? pitch(Sc.tap.s, Sc.tap.f).midi : null;
  let kind: CoachKind = 'todo', text: string;
  if (p < 8) { const wv = STEPS[p - 1] === 2, where = fr[0] === 0 ? `the open ${ord(S3)} string` : `the ${ord(S3)} string, fret ${fr[0]}`; kind = Sc.msg ? 'try' : 'todo'; text = Sc.msg || (p === 1 ? `${Sc.root} is on ${where}. Next: a whole step up, two frets.` : `${nm[p - 1]}. Next: a ${wv ? 'whole step up, two frets' : 'half step up, one fret'}.`); }
  else {
    text = `${Sc.root} major on the ${ord(S3)} string${fr[0] === 0 ? `, which starts on ${Sc.root}` : ''}: ${nm.slice(0, 7).join(' ')} ${nm[7]}. Tap a note, or play the whole scale.`;
    if (Sc.cur >= 0) { const wv = Sc.cur > 0 && STEPS[Sc.cur - 1] === 2; text = `${nm[Sc.cur]}: note ${Sc.cur % 7 + 1} of ${Sc.root} major.${Sc.cur > 0 ? ` A ${wv ? 'whole' : 'half'} step up from ${nm[Sc.cur - 1]}.` : ''}`; }
    else if (Sc.tap && !(Sc.tap.s === S3 && fr.includes(Sc.tap.f))) { kind = 'try'; text = `That's ${alias(pitch(Sc.tap.s, Sc.tap.f).name)}, not in ${Sc.root} major on this string.`; }
  }
  const rootBtn = (r: string) => <Press key={r} onPress={() => setRoot(r)} selected={Sc.root === r} style={[x.rootbtn, Sc.root === r && { backgroundColor: C.rust, borderColor: C.rust }]}><Text style={{ fontWeight: '800', fontSize: 21.5, color: Sc.root === r ? C.white : C.ink }}>{r}</Text></Press>;
  return <Shell id="scales" nav={nav} head="Build any major scale" why="Pick a starting note, then build the scale with the recipe: W–W–H–W–W–W–H.">
    <View style={x.pickhead}><Text style={x.sect}>Start on</Text><Press onPress={() => { Sc.labels = Sc.labels === 'num' ? 'name' : 'num'; force(); }} selected={Sc.labels === 'name'} style={[x.toggle, Sc.labels === 'name' && x.toggleOn]}><Text style={{ fontWeight: '700', fontSize: 14.5, color: Sc.labels === 'name' ? C.white : C.ink }}>Note names</Text></Press></View>
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, marginBottom: 4 }}>{['G', 'C', 'D'].map(rootBtn)}<View style={{ width: 6 }} />{['A', 'B', 'E', 'F'].map(rootBtn)}</View>
    <Coach kind={kind} text={text} stepKey={`scalesX:${Sc.root}`} />
    <View style={{ marginTop: 10 }}><Board ref={board} marks={marks} hl={S3} mute5 onTap={fret} tapKey={tk} /></View>
    <Piano openMidi={rm} sel={sel != null && sel >= rm && sel <= rm + 12 ? sel : null} onKey={m => { const f = m - TUNING[S3].midi; if (f >= 0 && f <= MAX_FRET) fret(S3, f); }} />
    <RecipeBar fr={fr} labels={lab} cur={Sc.cur} onNote={hit} />
    <Btn small play title={`Play ${Sc.root} major`} disabled={p < 8} style={{ marginTop: 10, flex: 0 }} onPress={() => void playAll()} />
    {p >= 8 && <OnBanjo key={Sc.root} text={`Play ${Sc.root} major on your ${ord(S3)} string: ${fr[0] === 0 ? 'open' : 'fret ' + fr[0]}, then frets ${fr.slice(1).join(', ')}. Then play it back down.`} />}
  </Shell>;
}

// Shared by the three chord free-play pages
const info = (pk: Pick) => { const lst = listPick(pk), names = lst.map(([s, f]) => pitch(s, f).name); return { l: lst, names, ch: lst.length >= 3 ? nameChord(names) : null }; };
function useChordBoard() { const [tk, setTk] = useState(0); return { tk, bump: () => setTk(k => k + 1), board: useRef<BoardHandle>(null) }; }

// ---------- Any major chord, anywhere ----------
export function ChordsX({ nav }: { nav: Nav }) {
  const force = useForce(), { tk, bump, board } = useChordBoard(), M = useRef({ pick: {} as Pick, last: null as string | null, pop: 0, made: [] as string[] }).current;
  const inf = (pk: Pick) => {
    const r = info(pk); let shape: string | null = null, where = '';
    if (r.ch && r.ch.q === 'maj') {
      const fx = r.l.map(([, f]) => f).filter(f => f > 0), span = fx.length ? Math.max(...fx) - Math.min(...fx) : 0, deg = ([s, f]: Pos) => r.ch!.t.indexOf(pitch(s, f).name);
      if (span <= 3) { const m = SHAPES.find(([, d]) => r.l.every(xx => d[4 - xx[0]] === deg(xx))); shape = m ? m[0] : null; }
      const fr = r.l.map(([, f]) => f), lo = Math.min(...fr), hi = Math.max(...fr); where = hi === 0 ? 'with open strings' : lo === hi ? `at fret ${lo}` : `around frets ${lo}–${hi}`;
    }
    return { ...r, shape, where, key: r.l.map(xx => xx.join(':')).join(',') };
  };
  const { l: lst, names, ch, shape, where } = inf(M.pick), isMaj = ch?.q === 'maj';
  const fret = (s: number, f: number) => {
    if (s === 5) return muteToast();
    if (M.pick[s] === f) delete M.pick[s]; else M.pick[s] = f; void play('banjo', pitch(s, f).midi);
    const r = inf(M.pick);
    if (r.ch && r.ch.q === 'maj' && r.key !== M.last) { M.last = r.key; M.pop++; cheer(`That's ${r.ch.label}!`); const item = `${r.ch.label}${r.shape ? ` (${r.shape})` : ''}`; if (!M.made.includes(item)) M.made.push(item); setTimeout(() => playChord(r.l), 350); }
    bump(); force();
  };
  const say = isMaj ? 'Try another one: a different major chord, or the same one somewhere else on the neck.' : M.made.length ? 'Build another major chord, anywhere on the neck.' : 'Build any major chord, anywhere on the neck. Tap one note per string.';
  let kind: CoachKind = 'todo', text: string;
  if (isMaj) { kind = 'good'; const dn = names.length === 4 ? ch!.sp[ch!.t.indexOf(names[0])] : null;
    text = `${ch!.label} ${where}${shape ? (where === 'with open strings' ? `. That's the <b>${shape}</b>, with the nut as your barre` : `, using the <b>${shape}</b>`) : ''}.${dn && names[0] === names[3] ? ` ${dn} is played twice: four strings, three notes.` : ''}${shape ? '' : ' It isn\'t one of the three common shapes, and that\'s fine: it\'s still ' + ch!.label + '.'}`; }
  else if (!lst.length) text = 'Tap the notes of a major chord, one per string, on at least three strings.';
  else if (lst.length < 3) text = `${[...new Set(names)].map(sharp).join(' and ')} so far. Add notes on at least three strings.`;
  else text = ch?.q === 'min' ? `That's ${ch.label}, a minor chord. Look for a major chord.` : ch?.q === 'dim' ? `That's ${ch.label}. Look for a major chord.` : 'Not a major chord yet. Move a note and listen.';
  return <Shell id="chords" nav={nav} head="Any major chord, anywhere" why="Build a major chord anywhere on the neck. We'll name it and tell you which shape your hand is making.">
    <Picky text={say} pop={M.pop} />
    <Board ref={board} marks={lst.map(([s, f]) => dot(s, f, sharp(pitch(s, f).name)))} mute5 onTap={fret} tapKey={tk} />
    {!!lst.length && <Row><Btn small play={lst.length >= 3} title={isMaj ? ch!.label : 'Play it'} disabled={lst.length < 3} onPress={() => playChord(lst)} /><Btn small title="Start over" onPress={() => { M.pick = {}; M.last = null; force(); }} /></Row>}
    {isMaj && <ScaleLink rootN={ch!.t[0]} sp0={ch!.sp[0]} q="maj" label={ch!.label} />}
    {!!M.made.length && <Muted>Chords you've made: {M.made.join(', ')}</Muted>}
    <StyleBar onPick={() => { if (listPick(M.pick).length >= 3) playChord(listPick(M.pick)); }} />
    <Coach kind={kind} text={text} stepKey="chordsX" />
  </Shell>;
}

// ---------- Any major, then its minor ----------
export function MinorX({ nav }: { nav: Nav }) {
  const force = useForce(), { tk, bump, board } = useChordBoard();
  const M = useRef<any>({ pick: {}, ph: 0, alt: false, pop: 0, done: [] }).current;
  const minName = () => nameChord([M.rootN, NAMES[(PC(M.rootN) + 3) % 12], NAMES[(PC(M.rootN) + 7) % 12]])!.label;
  const shown: Pick = M.ph === 2 && M.alt ? M.maj : M.pick, { l: lst, names, ch } = info(M.pick), marks: Mark[] = [];
  if (M.ph === 2) { const other = M.alt ? M.pick : M.maj; for (const [s, f] of listPick(other)) if (shown[s] !== f) marks.push({ s, f, fill: C.mustard, ghost: true }); }
  for (const [s, f] of listPick(shown)) marks.push(dot(s, f, sharp(pitch(s, f).name)));
  const fret = (s: number, f: number) => {
    if (s === 5) return muteToast(); M.alt = false;
    if (M.ph === 2) { M.pick = {}; M.ph = 0; }
    if (M.pick[s] === f) delete M.pick[s]; else M.pick[s] = f; void play('banjo', pitch(s, f).midi);
    const r = info(M.pick);
    if (r.ch && r.ch.q === 'maj' && (M.ph === 0 || r.ch.t[0] !== M.rootN)) { M.ph = 1; M.maj = { ...M.pick }; M.majName = r.ch.label; M.rootN = r.ch.t[0]; M.pop++; cheer(`That's ${r.ch.label}!`); setTimeout(() => playChord(r.l), 350); }
    else if (M.ph === 1 && r.ch && r.ch.q === 'min' && r.ch.t[0] === M.rootN) { M.ph = 2; M.minLabel = r.ch.label; M.pop++; M.done.push(r.ch.label); cheer(`Nice, that's ${r.ch.label}!`); setTimeout(() => playChord(r.l), 350); }
    bump(); force();
  };
  const say = M.ph === 0 ? (M.done.length ? 'Build another major chord, anywhere on the neck.' : 'Build any major chord, anywhere on the neck. Tap one note per string.') : M.ph === 1 ? `Now turn ${M.majName} into ${minName()}.` : 'Compare them below. Then tap the neck to build another major chord.';
  let kind: CoachKind = 'todo', text: string;
  if (M.ph === 2) { kind = 'good'; text = `${M.majName} to ${M.minLabel}: one note dropped one fret. Tap ${M.majName} and ${M.minLabel} to compare.`; }
  else if (!lst.length) text = 'Tap the notes of a major chord, one per string, on at least three strings.';
  else if (lst.length < 3) text = `${[...new Set(names)].map(sharp).join(' and ')} so far. Add notes on at least three strings.`;
  else if (M.ph === 0) text = ch?.q === 'min' ? `That's ${ch.label}, a minor chord. Start from a major chord this time.` : ch?.q === 'dim' ? `That's ${ch.label}. Look for a major chord.` : 'Not a major chord yet. Move a note and listen.';
  else text = ch?.q === 'maj' && ch.t[0] === M.rootN ? `That's still ${M.majName}. Which note turns it minor, and which way does it move?` : ch?.q === 'min' ? `That's ${ch.label}, but we're after ${minName()}. Move one note of your ${M.majName}.` : `Not quite. Move one note of your ${M.majName} to make ${minName()}.`;
  return <Shell id="minor" nav={nav} head="Any major, then its minor" why="Build any major chord, anywhere on the neck. Once it's recognized, turn it into its minor.">
    <Picky text={say} pop={M.pop} />
    <Board ref={board} marks={marks} mute5 onTap={fret} tapKey={tk} />
    {M.ph > 0 && <><Row><Btn small play title={M.majName} onPress={() => { if (M.ph === 2) { M.alt = true; force(); } playChord(listPick(M.maj)); }} />
      <Btn small play title={M.ph === 2 ? M.minLabel : minName()} disabled={M.ph !== 2} onPress={() => { M.alt = false; force(); playChord(listPick(M.pick)); }} /></Row>
      <ScaleLink rootN={M.rootN} sp0={M.majName.split(' ')[0]} q={M.ph === 2 ? 'min' : 'maj'} label={M.ph === 2 ? M.minLabel : M.majName} /></>}
    {!!M.done.length && <Muted>Minors you've made: {M.done.join(', ')}</Muted>}
    <StyleBar onPick={() => playChord(listPick(M.ph === 2 && M.alt ? M.maj : M.pick))} />
    <Coach kind={kind} text={text} stepKey="minorX" />
  </Shell>;
}

// ---------- Any major, then its 7 ----------
export function SeventhX({ nav }: { nav: Nav }) {
  const force = useForce(), { tk, bump, board } = useChordBoard();
  const M = useRef<any>({ pick: {}, ph: 0, view: null, pop: 0, done: [] }).current;
  // Names around the 7 chord: the ♭7, the chord it resolves to (a 5th below) and the 4 chord before it (a whole step below the root).
  const parts = () => {
    const r = PC(M.rootN), LET = 'CDEFGAB', sp0 = M.majName.split(' ')[0], li = LET.indexOf(sp0[0]), tr = (r + 5) % 12, fr = (r + 10) % 12;
    const tg = nameChord([NAMES[tr], NAMES[(tr + 4) % 12], NAMES[(tr + 7) % 12]])!, four = nameChord([NAMES[fr], NAMES[(fr + 4) % 12], NAMES[(fr + 7) % 12]])!;
    return { sev: sp0 + '7', b7: NAMES[(r + 10) % 12] as string, b7sp: spellIn(LET[(li + 6) % 7], NAMES[(r + 10) % 12]), ok: [0, 4, 7, 10].map(k => NAMES[(r + k) % 12] as string), tgt: tg.sp[0], tgtNotes: tg.t, four: four.sp[0], fourNotes: four.t };
  };
  const isSev = (nn: string[]) => { const P = parts(), u = new Set(nn); return nn.length >= 3 && u.size >= 3 && nn.every(n => P.ok.includes(n)) && u.has(M.rootN) && u.has(P.b7); };
  // Each string moves to the nearest note of the other chord; smallest total move wins, wide stretches count against it.
  const near = (notes: string[]): Pos[] => {
    const from = listPick(M.sev), cand = from.map(([s, f]) => [...Array(MAX_FRET + 1).keys()].filter(g => notes.includes(pitch(s, g).name)).sort((a, b) => Math.abs(a - f) - Math.abs(b - f)).slice(0, 4));
    let best: number[] | null = null, bestK: number | null = null;
    const walk = (i: number, pk: number[]) => {
      if (i === from.length) {
        const nm = new Set(pk.map((g, k) => pitch(from[k][0], g).name)); if (nm.size < Math.min(3, from.length)) return;
        const move = pk.reduce((a, g, k) => a + Math.abs(g - from[k][1]), 0), fx = pk.filter(g => g > 0), span = fx.length ? Math.max(...fx) - Math.min(...fx) : 0, key = (move + 2 * Math.max(0, span - 3)) * 100 + span;
        if (bestK == null || key < bestK) { bestK = key; best = pk.slice(); } return;
      }
      for (const g of cand[i]) { pk.push(g); walk(i + 1, pk); pk.pop(); }
    };
    walk(0, []); return from.map(([s], k) => [s, best ? best[k] : cand[k][0]]);
  };
  const landing = () => near(parts().tgtNotes), fourV = () => near(parts().fourNotes);
  const { l: lst, names, ch } = info(M.pick), P = M.ph > 0 ? parts() : null, marks: Mark[] = [];
  const shown: Pos[] = M.view === 'maj' ? listPick(M.maj) : M.view === 'res' ? landing() : M.view === 'four' ? fourV() : lst;
  if (M.view) for (const [s, f] of (M.view === 'res' || M.view === 'four' ? listPick(M.sev) : lst)) if (!shown.some(q => q[0] === s && q[1] === f)) marks.push({ s, f, fill: C.navy, ghost: true });
  for (const [s, f] of shown) marks.push(dot(s, f, sharp(pitch(s, f).name), M.view === 'res' ? C.forest : M.view === 'four' ? C.mustard : P && M.view !== 'maj' && pitch(s, f).name === P.b7 ? C.rust : C.navy));
  const fret = (s: number, f: number) => {
    if (s === 5) return muteToast(); M.view = null;
    if (M.ph === 2) { M.pick = {}; M.ph = 0; }
    if (M.pick[s] === f) delete M.pick[s]; else M.pick[s] = f; void play('banjo', pitch(s, f).midi);
    const r = info(M.pick);
    if (r.ch && r.ch.q === 'maj' && (M.ph === 0 || r.ch.t[0] !== M.rootN)) { M.ph = 1; M.maj = { ...M.pick }; M.majName = r.ch.label; M.rootN = r.ch.t[0]; M.pop++; cheer(`That's ${r.ch.label}!`); setTimeout(() => playChord(r.l), 350); }
    else if (M.ph === 1 && isSev(r.names)) { const Pp = parts(); M.ph = 2; M.sev = { ...M.pick }; M.pop++; if (!M.done.includes(Pp.sev)) M.done.push(Pp.sev); cheer(`Nice, that's ${Pp.sev}!`); setTimeout(() => playChord(r.l), 350); }
    bump(); force();
  };
  const res = async () => {
    const t = seqNext(), F = fourV(), dur = BAR;
    M.view = 'four'; force(); playChord(F, true); await wait(dur); if (t !== seqCurrent()) return;
    M.view = null; force(); playChord(listPick(M.sev), true); await wait(dur); if (t !== seqCurrent()) return;
    M.view = 'res'; force(); const L2 = landing(), fr = [...L2, ...F, ...listPick(M.sev)].map(q => q[1]); board.current?.scrollToFret((Math.min(...fr) + Math.max(...fr)) / 2, true); playChord(L2, true);
  };
  const say = M.ph === 0 ? (M.done.length ? 'Build another major chord, anywhere on the neck.' : 'Build any major chord, anywhere on the neck. Tap one note per string.')
    : M.ph === 1 ? `Now turn ${M.majName} into ${P!.sev}: add its ♭7, ${P!.b7sp}.` : `${P!.sev} leans toward ${P!.tgt}. Tap ${P!.four} → ${P!.sev} → ${P!.tgt} to hear it land. Then tap the neck to build another.`;
  let kind: CoachKind = 'todo', text: string;
  if (M.ph === 2) { kind = 'good'; text = M.view === 'res' ? `${P!.sev} pulls to ${P!.tgt}: the ♭7, ${P!.b7sp}, slides down one fret into it. That's the 4–5–1.` : `${P!.sev}: ${M.majName} plus ${P!.b7sp}, its ♭7. Compare it with ${M.majName.replace(' major', '')}, then tap ${P!.four} → ${P!.sev} → ${P!.tgt}.`; }
  else if (!lst.length) text = 'Tap the notes of a major chord, one per string, on at least three strings.';
  else if (lst.length < 3) text = `${[...new Set(names)].map(sharp).join(' and ')} so far. Add notes on at least three strings.`;
  else if (M.ph === 0) text = ch?.q === 'min' ? `That's ${ch.label}, a minor chord. Start from a major chord this time.` : ch?.q === 'dim' ? `That's ${ch.label}. Look for a major chord.` : 'Not a major chord yet. Move a note and listen.';
  else { const bad = names.filter(n => !P!.ok.includes(n)), u = new Set(names);
    text = bad.length ? `${[...new Set(bad)].map(alias).join(' and ')} ${bad.length > 1 ? 'aren\'t' : 'isn\'t'} in ${P!.sev}. Its notes are ${P!.ok.map((n, k) => (k === 3 ? P!.b7sp : sharp(n))).join(', ')}.`
      : !u.has(M.rootN) ? `Keep a ${sharp(M.rootN)}: the chord needs its root.` : `Still ${M.majName}. Swap one doubled note, or the 5, for ${P!.b7sp}.`; }
  return <Shell id="seventh" nav={nav} head="Any major, then its 7" why="Build any major chord, anywhere on the neck. Then add its ♭7 and hear where it wants to go.">
    <Picky text={say} pop={M.pop} />
    <Coach kind={kind} text={text} stepKey="seventhX" />
    <View style={{ marginTop: 10 }}><Board ref={board} marks={marks} mute5 onTap={fret} tapKey={tk} /></View>
    {M.ph > 0 && <><Row><Btn small play title={M.majName.replace(' major', '')} onPress={() => { M.view = M.ph === 2 ? 'maj' : null; force(); playChord(listPick(M.maj)); }} />
      <Btn small play title={P!.sev} disabled={M.ph !== 2} onPress={() => { M.view = null; force(); playChord(listPick(M.sev)); }} /></Row>
      <Row style={{ marginTop: 8 }}><Btn small play title={`${P!.four} → ${P!.sev} → ${P!.tgt}`} disabled={M.ph !== 2} onPress={() => void res()} /></Row>
      <ScaleLink rootN={M.rootN} sp0={M.majName.split(' ')[0]} q={M.ph === 2 ? '7' : 'maj'} label={M.ph === 2 ? P!.sev : M.majName} /></>}
    {!!M.done.length && <Muted>Sevenths you've made: {M.done.join(', ')}</Muted>}
    <StyleBar onPick={() => playChord(M.view === 'maj' ? listPick(M.maj) : M.view === 'res' ? landing() : M.view === 'four' ? fourV() : listPick(M.pick))} />
  </Shell>;
}

export const EXPLORE: Record<string, (p: { nav: Nav }) => ReactNode> = { notesX: NotesX, scalesX: ScalesX, chordsX: ChordsX, minorX: MinorX, seventhX: SeventhX };

const x = StyleSheet.create({
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 7, backgroundColor: C.mustard },
  tagText: { fontSize: 12.5, fontWeight: '800', letterSpacing: 0.4, color: C.ink },
  pickhead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 6, marginHorizontal: 2 },
  sect: { fontSize: 13, fontWeight: '800', letterSpacing: 0.9, textTransform: 'uppercase', color: C.ink },
  toggle: { height: 30, paddingHorizontal: 10, borderRadius: 9, borderWidth: 2, borderColor: C.line, backgroundColor: C.card, justifyContent: 'center' },
  toggleOn: { backgroundColor: C.navy, borderColor: C.navy },
  nb: { width: 56, height: 56, borderRadius: 14, backgroundColor: C.card, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  rootbtn: { flex: 1, height: 50, borderRadius: 12, borderWidth: 2, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  pstyle: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 12 },
  psL: { fontSize: 14, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase', color: C.ink2, marginRight: 2 },
  pchip: { paddingVertical: 6, paddingHorizontal: 11, borderRadius: 999, borderWidth: 2, borderColor: C.line, backgroundColor: C.card },
});
