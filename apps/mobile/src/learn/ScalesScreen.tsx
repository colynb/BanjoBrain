// Scale explorer: pick a root and a scale type, see it on one string next to the major scale, and hear it.
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { C } from './theme';
import { Board, type BoardHandle, type Mark } from './Board';
import { Btn, Display, Draft, Press, SectLabel } from './ui';
import { Bar, Header, NavLabel, type Nav } from './chrome';
import { ScaleStrip } from './widgets';
import { play, seqCancel, seqCurrent, seqNext, wait } from './audio';
import { ROOTS } from './recipes';
import { SCALE_TYPES, buildScale } from './scaletypes';
import { ord, pitch } from './music';
import { l } from './LessonScreen';

const STEP_MS = 360;

export function ScalesScreen({ nav }: { nav: Nav }) {
  const [root, setRoot] = useState(7), [type, setType] = useState('minor');
  const board = useRef<BoardHandle>(null), [rootN, sp] = ROOTS[root], t = SCALE_TYPES.find(x => x.id === type)!;
  const b = buildScale(rootN, sp, t), major = buildScale(rootN, sp, SCALE_TYPES[0]), name = `${sp} ${t.name.toLowerCase()}`;
  useEffect(() => () => seqCancel(), []);
  useEffect(() => {
    seqCancel();
    const id = setTimeout(() => board.current?.scrollFretToLeft(b.frets[0]), 250);
    return () => clearTimeout(id);
  }, [root, type]);

  // Notes the scale lowers keep a faded dot where the major scale has them.
  const marks: Mark[] = [
    ...b.notes.flatMap((n, i) => (n.altered ? [{ s: b.string, f: b.frets[i] + 1, fill: C.grey, ghost: true }] : [])),
    ...[...b.notes, b.notes[0]].map((n, i) => ({
      s: b.string, f: b.frets[i], label: n.label,
      fill: n.label === '1' ? C.rust : n.altered ? C.mustard : C.navy, text: n.altered ? C.ink : C.white,
    })),
  ];
  const run = async (frets: number[]) => {
    // Up and back down. The fretboard lights each note itself as it sounds.
    const tk = seqNext(), seq = [...frets, ...frets.slice(0, -1).reverse()];
    for (const f of seq) {
      if (tk !== seqCurrent()) return;
      board.current?.scrollToFret(f); void play('banjo', pitch(b.string, f).midi); await wait(STEP_MS);
    }
  };

  return <View style={{ flex: 1 }}>
    <Header bg={C.mustard} onBack={nav.pop} center={<NavLabel>Scale explorer</NavLabel>} />
    <ScrollView style={{ flex: 1 }} contentContainerStyle={l.body} showsVerticalScrollIndicator={false}>
      <Display style={{ marginHorizontal: 2, marginTop: 8, marginBottom: 6 }}>Same 12 notes, different moods</Display>
      <View style={{ marginTop: 4 }}><Board ref={board} marks={marks} mute5 onTap={(s, f) => { if (s !== 5) void play('banjo', pitch(s, f).midi); }} /></View>
      <Text style={x.hint}>{`${cap(ord(b.string))} string, ${b.frets[0] ? `fret ${b.frets[0]}` : 'open'} up to fret ${b.frets[b.frets.length - 1]}.`}{b.changed.length ? ' Faded dots are where major has the note.' : ''}</Text>
      <View style={x.row}>
        <Btn small play playKey={`sc-${name}`} title={name} onPress={() => void run(b.frets)} />
        {type !== 'major' && <Btn small play playKey={`sc-maj-${sp}`} title={`${sp} major`} onPress={() => void run(major.frets)} />}
      </View>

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
  card: { marginTop: 16, padding: 16, borderRadius: 18, backgroundColor: C.card, borderWidth: 2, borderColor: C.line },
  head: { fontSize: 24, fontWeight: '800', color: C.ink },
  recipe: { fontSize: 19, fontWeight: '800', color: C.rustd, marginTop: 4 },
  about: { fontSize: 18, lineHeight: 25, color: C.ink, marginTop: 8 },
  line: { fontSize: 17, color: C.ink, marginTop: 6 },
  hint: { fontSize: 15.5, color: C.ink2, marginTop: 6, marginHorizontal: 2 },
});
