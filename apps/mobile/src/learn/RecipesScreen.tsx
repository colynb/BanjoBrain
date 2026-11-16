// Chord recipes: pick a major chord, pick a change, and see the one rule that makes it on the neck and in the scale.
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { C } from './theme';
import { Board, type Arc, type BoardHandle, type Mark } from './Board';
import { Btn, Display, Draft, Press, Rich, SectLabel } from './ui';
import { Bar, Header, NavLabel, type Nav } from './chrome';
import { ScaleStrip } from './widgets';
import { showInfo } from './sheets';
import { BAR, play, seqCancel, seqCurrent, seqNext, strumNotes, wait } from './audio';
import { CHANGES, ROOTS, midis, recipes, type Change, type Note, type ShapeId } from './recipes';
import { pitch } from './music';
import { l } from './LessonScreen';

// Chord tones keep the colors the lessons use: 1 rust, 3 mustard, 5 forest, ♭7 navy.
const DEG_FILL: Record<string, [string, string]> = { '1': [C.rust, C.white], '3': [C.mustard, C.ink], '♭3': [C.mustard, C.ink], '5': [C.forest, C.white], '♭5': [C.forest, C.white], '♭7': [C.navy, C.white] };
const LIT: Record<number, 0 | 1 | 2 | 3> = { 0: 0, 2: 1, 4: 2, 6: 3 };

export function RecipesScreen({ nav }: { nav: Nav }) {
  const [root, setRoot] = useState(7), [change, setChange] = useState<Change>('min'), [shape, setShape] = useState<ShapeId>('barre'), [view, setView] = useState<'maj' | 'res'>('res');
  const board = useRef<BoardHandle>(null), [rootN, sp] = ROOTS[root], all = recipes(rootN, sp, change), r = all.find(a => a.shape === shape)!.recipe, ch = CHANGES.find(c => c.id === change)!;
  useEffect(() => () => seqCancel(), []);
  useEffect(() => {
    setView('res'); seqCancel();
    const fr = [...r.major, ...r.result].map(n => n.f), t = setTimeout(() => board.current?.scrollToFret(fr.includes(0) ? 0 : (Math.min(...fr) + Math.max(...fr)) / 2, true), 250);
    return () => clearTimeout(t);
  }, [root, change, shape]);

  const shown: Note[] = view === 'maj' ? r.major : r.result;
  const marks: Mark[] = [
    // The major chord's notes that moved stay faded, so you can see where they came from.
    ...(view === 'res' ? r.moves.map(m => ({ s: m.s, f: m.from, fill: C.grey, ghost: true })) : []),
    ...shown.map(n => ({ s: n.s, f: n.f, label: n.deg, fill: DEG_FILL[n.deg][0], text: DEG_FILL[n.deg][1] })),
  ];
  const arcs: Arc[] = view === 'res' ? r.moves.map(m => ({ s: m.s, from: m.from, to: m.to, label: m.to < m.from ? `−${m.from - m.to}` : `+${m.to - m.from}`, slide: true, name: `${m.fromName} moves ${m.to < m.from ? 'down' : 'up'} to ${m.toName}` })) : [];
  const playChord = (which: 'maj' | 'res') => { seqNext(); setView(which); void strumNotes(midis(which === 'maj' ? r.major : r.result)); };
  const playBoth = async () => {
    const t = seqNext(); setView('maj'); void strumNotes(midis(r.major)); await wait(BAR); if (t !== seqCurrent()) return;
    setView('res'); void strumNotes(midis(r.result));
  };

  return <View style={{ flex: 1 }}>
    <Header bg={C.rust} onBack={nav.pop} center={<NavLabel>Chord recipes</NavLabel>} />
    <ScrollView style={{ flex: 1 }} contentContainerStyle={l.body} showsVerticalScrollIndicator={false}>
      <Display style={{ marginHorizontal: 2, marginTop: 8, marginBottom: 6 }}>One rule, new chord</Display>
      <View style={{ marginTop: 4 }}><Board ref={board} marks={marks} arcs={arcs} mute5 onTap={(s, f) => { if (s !== 5) void play('banjo', pitch(s, f).midi); }} /></View>
      <Text style={x.hint}>{view === 'maj' ? `Showing ${sp} major.` : `Showing ${r.name}. Faded dots are where the moved notes started.`}</Text>
      <View style={x.row}>
        <Btn small play playKey={`rc-maj-${sp}`} title={sp} onPress={() => playChord('maj')} />
        <Btn small play playKey={`rc-res-${r.name}`} title={r.name} onPress={() => playChord('res')} />
      </View>
      <Btn small play playKey={`rc-both-${r.name}`} title={`${sp} → ${r.name}`} onPress={() => void playBoth()} style={{ flex: 0, marginTop: 8 }} />

      <SectLabel style={{ marginTop: 4 }}>Start from</SectLabel>
      <View style={x.grid}>{ROOTS.map(([, name], k) => <Press key={name} selected={k === root} onPress={() => setRoot(k)} label={`${name} major`} style={[x.root, k === root && x.on]}>
        <Text style={[x.rootText, k === root && { color: C.white }]}>{name}</Text></Press>)}</View>

      <SectLabel>Position</SectLabel>
      <View style={x.row}>{all.map(a => <Press key={a.shape} selected={a.shape === shape} onPress={() => setShape(a.shape)} style={[x.chg, a.shape === shape && x.on]}>
        <Text style={[x.chgText, a.shape === shape && { color: C.white }]}>{a.name}</Text></Press>)}</View>
      <Press role="link" onPress={() => showInfo('shapes')} style={{ marginTop: 10, marginHorizontal: 2 }}><Text style={x.link}>Need a refresher on the shapes? ›</Text></Press>

      <SectLabel>Turn it into</SectLabel>
      <View style={x.row}>{CHANGES.map(c => <Press key={c.id} selected={c.id === change} onPress={() => setChange(c.id)} style={[x.chg, c.id === change && x.on]}>
        <Text style={[x.chgText, c.id === change && { color: C.white }]}>{c.name}</Text></Press>)}</View>

      <View style={x.rule}>
        <Text style={x.ruleHead}>{sp} → {r.name}</Text>
        <Text style={x.recipe}>1 · 3 · 5  →  {ch.recipe}</Text>
        <Rich text={`<b>${ch.rule}</b>`} style={x.ruleText} />
        {r.moves.map(m => <Text key={m.s} style={x.move}>{m.fromName} → {m.toName}: string {m.s}, fret {m.from} → {m.to ? `fret ${m.to}` : 'open'}</Text>)}
        <Text style={x.notes}>{r.name}: {r.resultNotes.join(', ')} · frets {r.frets}</Text>
      </View>

      <SectLabel>{`${sp} major scale`}</SectLabel>
      <ScaleStrip cells={r.scale.map((n, i) => ({ name: n, num: String(i + 1), lit: r.used.includes(i) ? LIT[i] : undefined, mark: r.flat.includes(i) ? '♭' : undefined }))} />
      <Text style={x.hint}>The numbers are notes of the scale. ♭ means one fret lower: {r.flat.map(i => { const d = `♭${i + 1}`; return `${d} is ${r.result.find(n => n.deg === d)?.name}`; }).join(', ')}.</Text>

      <Draft />
    </ScrollView>
    <Bar><Btn title="Back" onPress={nav.pop} /></Bar>
  </View>;
}

const x = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  root: { width: '15.2%', paddingVertical: 10, borderRadius: 12, borderWidth: 2, borderColor: C.line, backgroundColor: C.card, alignItems: 'center' },
  rootText: { fontSize: 17, fontWeight: '800', color: C.ink },
  row: { flexDirection: 'row', gap: 8, marginTop: 4 },
  chg: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 2, borderColor: C.line, backgroundColor: C.card, alignItems: 'center' },
  chgText: { fontSize: 17, fontWeight: '800', color: C.ink },
  on: { backgroundColor: C.ink, borderColor: C.ink },
  rule: { marginTop: 16, padding: 16, borderRadius: 18, backgroundColor: C.card, borderWidth: 2, borderColor: C.line },
  ruleHead: { fontSize: 24, fontWeight: '800', color: C.ink },
  recipe: { fontSize: 19, fontWeight: '800', color: C.rustd, marginTop: 4 },
  ruleText: { fontSize: 18, lineHeight: 25, color: C.ink, marginTop: 8 },
  move: { fontSize: 17, color: C.ink, marginTop: 4 },
  notes: { fontSize: 16, color: C.ink2, marginTop: 8 },
  link: { fontSize: 17, fontWeight: '800', color: C.rust },
  hint: { fontSize: 15.5, color: C.ink2, marginTop: 6, marginHorizontal: 2 },
});
