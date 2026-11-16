// Scale explorer: pick a root and a scale type, see it on one string next to the major scale, and hear it.
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { C } from './theme';
import { Board, type BoardHandle, type Mark } from './Board';
import { Btn, Display, Draft, Press, SectLabel } from './ui';
import { Bar, Header, NavLabel, type Nav } from './chrome';
import { ScaleStrip, Seg } from './widgets';
import { play, seqCancel, seqCurrent, seqNext, strumNotes, wait } from './audio';
import { ROOTS, recipes, type Note } from './recipes';
import { SCALE_TYPES, buildScale, scaleTriads, type Triad } from './scaletypes';
import { PC, ord, pitch } from './music';
import { l } from './LessonScreen';

const STEP_MS = 360, CHORD_MS = 750, BACK_EVERY = 4;
type Backing = 'none' | 'drone' | 'chord';
const BACKINGS: [Backing, string][] = [['none', 'None'], ['drone', 'Drone'], ['chord', 'Chord']];

export function ScalesScreen({ nav }: { nav: Nav }) {
  const [root, setRoot] = useState(7), [type, setType] = useState('minor'), [backing, setBacking] = useState<Backing>('none');
  const board = useRef<BoardHandle>(null), [rootN, sp] = ROOTS[root], t = SCALE_TYPES.find(x => x.id === type)!;
  const b = buildScale(rootN, sp, t), major = buildScale(rootN, sp, SCALE_TYPES[0]), name = `${sp} ${t.name.toLowerCase()}`;
  useEffect(() => () => seqCancel(), []);


  // Drone: the home chord's root and 5th, from a real Chord recipes shape (the lowest on the neck).
  const drone = (scaleOffs: number[]): Note[] => {
    const minor = !scaleOffs.includes(4), all = minor ? recipes(rootN, sp, 'min').map(r => r.recipe.result) : [...recipes(rootN, sp, 'min'), ...recipes(rootN, sp, '7')].map(r => r.recipe.major);
    const top = (z: Note[]) => Math.max(...z.map(n => n.f)), shape = all.sort((a, z) => top(a) - top(z))[0];
    const low = (deg: string) => shape.filter(n => n.deg === deg).sort((a, z) => pitch(a.s, a.f).midi - pitch(z.s, z.f).midi)[0];
    return [low('1'), low('5')].filter(Boolean);
  };
  // Chord: every scale note gets its own triad (built from the scale), on the top three strings near that note.
  const triads = scaleTriads(rootN, sp, t, b.frets, b.string), [ci, setCi] = useState(0);
  const triadNotes = (tr: Triad | null): Note[] => (tr ? tr.frets.map((f, j) => ({ s: [3, 2, 1][j], f, ...(({ label, name }) => ({ deg: label, name }))(tr.tones.find(x => (PC(rootN) + x.off) % 12 === PC(pitch([3, 2, 1][j], f).name))!) })) : []);
  const cur = triads[ci % triads.length] ?? null;
  const shown = backing === 'drone' ? drone(t.offs) : backing === 'chord' ? triadNotes(cur) : [];
  const centre = (z: Note[]) => { const fr = z.map(n => n.f); return (Math.min(...fr) + Math.max(...fr)) / 2; };
  useEffect(() => { setCi(0); }, [root, type]);
  // Show the backing when there is one; otherwise start the neck at the scale's root.
  useEffect(() => {
    seqCancel();
    const id = setTimeout(() => (shown.length ? board.current?.scrollToFret(centre(shown), true) : board.current?.scrollFretToLeft(b.frets[0])), 250);
    return () => clearTimeout(id);
  }, [root, type, backing]);
  // Notes the scale lowers keep a faded dot where the major scale has them.
  const chordMode = backing === 'chord', at = (n: Note) => shown.some(m => m.s === n.s && m.f === n.f);
  const marks: Mark[] = [
    ...b.notes.flatMap((n, i) => (n.altered ? [{ s: b.string, f: b.frets[i] + 1, fill: C.grey, ghost: true }] : [])),
    ...[...b.notes, b.notes[0]].map((n, i) => ({
      s: b.string, f: b.frets[i], label: n.label,
      fill: n.label === '1' ? C.rust : n.altered ? C.mustard : C.navy, text: n.altered ? C.ink : C.white,
    })).filter(m => !(chordMode && at({ s: m.s, f: m.f, deg: '', name: '' }))),
    // Drone notes are soft sage dots; the current chord is solid forest green, on top, labelled with note names
    // (so its notes aren't confused with the scale's numbers).
    ...shown.filter(n => chordMode || !(n.s === b.string && b.frets.includes(n.f))).map(n => (chordMode ? { s: n.s, f: n.f, label: n.name, fill: C.forest, text: C.white } : { s: n.s, f: n.f, label: n.deg, fill: C.sage, text: C.ink, r: 11 })),
  ];
  const strum = (tr: Triad | null) => { if (tr) void strumNotes(triadNotes(tr).map(n => pitch(n.s, n.f).midi), 40); };
  const pickChord = (k: number) => { seqCancel(); setCi(k); const z = triadNotes(triads[k]); if (z.length) board.current?.scrollToFret(centre(z)); strum(triads[k]); };
  const run = async (built: typeof b, scaleT: typeof t) => {
    // Up and back down. In chord mode each note brings its own chord, so the steps are slower.
    const frets = built.frets, tk = seqNext(), idx = [...frets.keys(), ...[...frets.keys()].slice(0, -1).reverse()];
    const trs = scaleTriads(rootN, sp, scaleT, built.frets, built.string), n = scaleT.offs.length;
    for (const [i, k] of idx.entries()) {
      if (tk !== seqCurrent()) return;
      const f = frets[k];
      if (chordMode) { const tr = trs[k % n]; if (scaleT === t) setCi(k % n); strum(tr); const z = triadNotes(tr); board.current?.scrollToFret(z.length ? centre(z) : f); }
      else {
        if (backing === 'drone' && i % BACK_EVERY === 0) void strumNotes(drone(scaleT.offs).map(m => pitch(m.s, m.f).midi), 0, 'banjo', false);
        board.current?.scrollToFret(f);
      }
      void play('banjo', pitch(built.string, f).midi); await wait(chordMode ? CHORD_MS : STEP_MS);
    }
  };

  return <View style={{ flex: 1 }}>
    <Header bg={C.mustard} onBack={nav.pop} center={<NavLabel>Scale explorer</NavLabel>} />
    <ScrollView style={{ flex: 1 }} contentContainerStyle={l.body} showsVerticalScrollIndicator={false}>
      <Display style={{ marginHorizontal: 2, marginTop: 8, marginBottom: 6 }}>Same 12 notes, different moods</Display>
      <View style={{ marginTop: 4 }}><Board ref={board} marks={marks} mute5 onTap={(s, f) => { if (s !== 5) void play('banjo', pitch(s, f).midi); }} /></View>
      <Text style={x.hint}>{`${cap(ord(b.string))} string, ${b.frets[0] ? `fret ${b.frets[0]}` : 'open'} up to fret ${b.frets[b.frets.length - 1]}.`}{b.changed.length ? ' Faded dots are where major has the note.' : ''}</Text>
      <View style={x.row}>
        <Btn small play playKey={`sc-${name}`} title={name} onPress={() => void run(b, t)} />
        {type !== 'major' && <Btn small play playKey={`sc-maj-${sp}`} title={`${sp} major`} onPress={() => void run(major, SCALE_TYPES[0])} />}
      </View>

      <Seg label="Backing" items={BACKINGS} on={backing} onPick={k => setBacking(k as Backing)} style={{ marginTop: 10 }} />
      {chordMode ? <>
        <Text style={x.hint}>Every note of the scale has its own chord. Green dots show it on the top three strings. Tap one to hear it.</Text>
        <View style={[x.grid, { marginTop: 8 }]}>{triads.map((tr, k) => tr && <Press key={k} selected={k === ci} onPress={() => pickChord(k)} label={`${tr.name} chord`} style={[x.chord, k === ci && x.chordOn]}>
          <Text style={[x.chordText, k === ci && { color: C.white }]}>{tr.name}</Text><Text style={[x.chordNum, k === ci && { color: C.white }]}>{b.notes[k].label}</Text></Press>)}</View>
      </> : <Text style={x.hint}>{backing === 'none' ? "Scales sound plain on their own. A drone or chord underneath brings out each one's mood." : `Pale dots are the drone: ${sp}'s root and 5th, played every few notes.`}</Text>}

      <SectLabel>Scale</SectLabel>
      <View style={x.grid}>{SCALE_TYPES.map(s => <Press key={s.id} selected={s.id === type} onPress={() => setType(s.id)} style={[x.chip, s.id === type && x.on]}>
        <Text style={[x.chipText, s.id === type && { color: C.white }]}>{s.name}</Text></Press>)}</View>

      <SectLabel>Start from</SectLabel>
      <View style={x.grid}>{ROOTS.map(([, n], k) => <Press key={n} selected={k === root} onPress={() => setRoot(k)} label={`${n} ${t.name}`} style={[x.root, k === root && x.on]}>
        <Text style={[x.rootText, k === root && { color: C.white }]}>{n}</Text></Press>)}</View>

      <View style={x.card}>
        <Text style={x.head}>{name}</Text>
        <Text style={x.recipe}>{b.notes.map(n => n.label).join(' · ')}</Text>
        <Text style={x.about}>{t.about}</Text>
        <Text style={x.line}>Notes: {b.notes.map(n => n.name).join(', ')}</Text>
        <Text style={x.line}>Frets apart: {b.gaps.join(' · ')}</Text>
        {b.changed.length > 0 && <Text style={x.line}>Lowered from major: {b.changed.map(c => `${c.from} → ${c.to}`).join(', ')}</Text>}
      </View>
      <SectLabel>{`Compared with ${sp} major`}</SectLabel>
      <ScaleStrip cells={major.notes.map((n, i) => {
        const here = b.notes.find(m => m.label.replace('♭', '') === String(i + 1));
        return { name: n.name, num: String(i + 1), lit: here ? (i === 0 ? 0 : here.altered ? 1 : 3) : undefined, mark: here?.altered ? '♭' : undefined };
      })} />
      <Text style={x.hint}>Lit notes are in the scale. ♭ means it's one fret lower than in major. Unlit notes are left out.</Text>
      <Draft />
    </ScrollView>
    <Bar><Btn title="Back" onPress={nav.pop} /></Bar>
  </View>;
}
const cap = (s: string) => s.replace(/^./, c => c.toUpperCase());

const x = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, borderWidth: 2, borderColor: C.line, backgroundColor: C.card },
  chipText: { fontSize: 17, fontWeight: '800', color: C.ink },
  root: { width: '15.2%', paddingVertical: 10, borderRadius: 12, borderWidth: 2, borderColor: C.line, backgroundColor: C.card, alignItems: 'center' },
  rootText: { fontSize: 17, fontWeight: '800', color: C.ink },
  on: { backgroundColor: C.ink, borderColor: C.ink },
  chord: { minWidth: 58, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, borderWidth: 2, borderColor: C.line, borderBottomWidth: 4, borderBottomColor: '#DCCBA9', backgroundColor: C.card, alignItems: 'center' },
  chordOn: { backgroundColor: C.forest, borderColor: C.forest, borderBottomColor: '#24432E' },
  chordText: { fontSize: 18, fontWeight: '800', color: C.ink },
  chordNum: { fontSize: 13, fontWeight: '700', color: C.ink2 },
  card: { marginTop: 16, padding: 16, borderRadius: 18, backgroundColor: C.card, borderWidth: 2, borderColor: C.line },
  head: { fontSize: 24, fontWeight: '800', color: C.ink },
  recipe: { fontSize: 19, fontWeight: '800', color: C.rustd, marginTop: 4 },
  about: { fontSize: 18, lineHeight: 25, color: C.ink, marginTop: 8 },
  line: { fontSize: 17, color: C.ink, marginTop: 6 },
  hint: { fontSize: 15.5, color: C.ink2, marginTop: 6, marginHorizontal: 2 },
});
