// Developer test screen: plays a Guitar Pro break note by note on the neck. Only reachable in dev builds.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { C } from './theme';
import { Board, type Arc, type BoardHandle, type Mark } from './Board';
import { Btn, Display, Press } from './ui';
import { Bar, Header, NavLabel, type Nav } from './chrome';
import { playBreak, stopBreak } from './audio';
import { boardFret, checkBreak, scheduleBreak, type Break, type BreakNote } from './breaks';
import { sharp } from './music';

const BREAKS: Break[] = [require('./breaks/foggy-mountain-special.json'), require('./breaks/technique-test.json'), require('./breaks/cripple-creek.json'), require('./breaks/wagon-wheel.json')];
// Backing parts (Guitar Pro guitar tracks) that can play behind a break, by break title.
const BACKING: Record<string, Break> = {
  'Wagon Wheel': require('./breaks/wagon-wheel-guitar.json'),
  'Cripple Creek': require('./breaks/cripple-creek-guitar.json'), // the file's own Rhythm Guitar track
};
const LEGATO_NAME = { hammer: 'hammer-on', pull: 'pull-off', slide: 'legato slide' } as const;
// Tab symbol, slur arc (no new pick), slide line.
const ARC = { hammer: ['H', true, false], pull: ['P', true, false], slide: ['sl.', true, true] } as const;
// Bend sizes as Guitar Pro writes them: a whole step is "full".
const bendLabel = (st: number) => ({ 2: 'full', 1: '½', 0.5: '¼' } as Record<number, string>)[st] ?? `${st / 2}`;

export function BreakPlayer({ nav }: { nav: Nav }) {
  const [which, setWhich] = useState(0), b = BREAKS[which], problems = useMemo(() => checkBreak(b), [b]);
  const [bpm, setBpm] = useState(b.tempo), [cur, setCur] = useState(-1), [playing, setPlaying] = useState(false), board = useRef<BoardHandle>(null);
  useEffect(() => {
    const first = b.events[0], t = setTimeout(() => board.current?.scrollToFret(boardFret(first.string, first.fret), true), 300);
    return () => { clearTimeout(t); stopBreak(); };
  }, [b]);
  const stop = () => { stopBreak(); setPlaying(false); setCur(-1); };
  // Loop is read when the break ends, so it can be switched on or off mid-play.
  const [loop, setLoop] = useState(false), loopRef = useRef(false);
  const toggleLoop = () => { loopRef.current = !loopRef.current; setLoop(loopRef.current); };
  const backing = BACKING[b.title], [withBacking, setWithBacking] = useState(true);
  const toggleBacking = () => { if (playing) stop(); setWithBacking(v => !v); };
  const start = () => {
    setPlaying(true); setCur(-1);
    void playBreak(scheduleBreak(b, bpm, backing && withBacking ? backing : undefined), i => { setCur(i); board.current?.scrollToFret(boardFret(b.events[i].string, b.events[i].fret)); }, () => {
      if (loopRef.current) return start();
      setPlaying(false); setCur(-1);
    });
  };
  const pickTempo = (t: number) => { if (playing) stop(); setBpm(t); };
  const pickBreak = (k: number) => { stop(); setWhich(k); setBpm(BREAKS[k].tempo); };

  // Everything picked at the current moment, plus a faint preview of what comes next.
  const now = cur >= 0 ? b.events[cur].start : null, nextStart = now == null ? b.events[0].start : b.events.find(e => e.start > now)?.start;
  const isNow = (e: BreakNote, k: number) => e.start === now && (e.grace ? cur === k : !b.events[cur].grace);
  // A note reached by a hammer-on, pull-off or slide also shows the note it came from, faded, joined by the tab mark.
  const arcs: Arc[] = [], from: Mark[] = [];
  b.events.forEach((e, k) => {
    if (!isNow(e, k)) return;
    if (e.bend?.semitones) {
      const f = boardFret(e.string, e.fret);
      arcs.push({ s: e.string, from: f, to: f, label: bendLabel(e.bend.semitones), bend: true, name: `bend ${bendLabel(e.bend.semitones)}` });
    }
    if (!(e.legato || e.shift)) return;
    const prev = b.events.slice(0, k).reverse().find(p => p.string === e.string);
    if (!prev) return;
    const pf = boardFret(prev.string, prev.fret), [label, slur, slide] = e.legato ? ARC[e.legato] : (['sl.', false, true] as const);
    arcs.push({ s: e.string, from: pf, to: boardFret(e.string, e.fret), label, slur, slide, name: `${e.legato ? LEGATO_NAME[e.legato] : 'shift slide'} from fret ${prev.fret} to fret ${e.fret}` });
    from.push({ s: e.string, f: pf, label: sharp(prev.note.replace(/\d/, '')), fill: C.grey, r: 11 });
  });
  const marks: Mark[] = [...from, ...b.events.flatMap<Mark>((e, k) => {
    const s = e.string, f = boardFret(e.string, e.fret);
    if (isNow(e, k)) {
      // Picked notes are rust; notes the left hand sounds (hammer-on, pull-off, slide) are green; bends are mustard.
      const fill = e.bend ? C.mustard : e.legato ? C.forest : C.rust;
      return [{ s, f, label: sharp(e.note.replace(/\d/, '')), fill, text: e.bend ? C.ink : C.white }];
    }
    if (e.start === nextStart) return [{ s, f, fill: C.navy, ghost: true }];
    return [];
  })];
  const e = cur >= 0 ? b.events[cur] : null;
  const where = e ? `Bar ${e.measure}${e.pass ? ` (${e.pass === 2 ? '2nd' : `${e.pass}th`} time)` : ''}, beat ${e.beat} · string ${e.string}, ${e.fret ? `fret ${e.fret}` : 'open'}${e.grace ? ' · grace' : ''}${e.legato ? ` · ${LEGATO_NAME[e.legato]}` : ''}${e.shift ? ' · shift slide' : ''}${e.bend ? ` · bend +${e.bend.semitones}` : ''}` : `${b.events.length} notes · ${b.lengthBeats / b.timeSignature[0]} bars`;

  return <View style={{ flex: 1 }}>
    <Header bg={C.navy} onBack={nav.pop} center={<NavLabel>Break player · test</NavLabel>} />
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}>
      <Display>{b.title}</Display>
      <Board ref={board} marks={marks} arcs={arcs} />
      <Text accessibilityLiveRegion="polite" style={x.where}>{where}</Text>
      <Text style={x.note}>H hammer-on · P pull-off · sl. slide · arrow = bend. A curved slur means the note isn't picked again.</Text>
      <View style={x.row}>
        <Text style={x.lbl}>Break</Text>
        {BREAKS.map((k, n) => <Press key={k.title} selected={which === n} onPress={() => pickBreak(n)} style={[x.chip, which === n && x.chipOn]}>
          <Text style={{ fontWeight: '700', fontSize: 13, color: which === n ? C.white : C.ink }}>{k.title}</Text></Press>)}
      </View>
      <View style={x.row}>
        <Text style={x.lbl}>Tempo</Text>
        {[...new Set([60, 90, b.tempo, 180])].sort((p, q) => p - q).map(t => <Press key={t} selected={bpm === t} onPress={() => pickTempo(t)} style={[x.chip, bpm === t && x.chipOn]}>
          <Text style={{ fontWeight: '700', fontSize: 13, color: bpm === t ? C.white : C.ink }}>{t}{t === b.tempo ? ' (full)' : ''}</Text></Press>)}
      </View>
      <View style={x.row}>
        <Text style={x.lbl}>Loop</Text>
        <Press selected={loop} onPress={toggleLoop} label="Loop the break" style={[x.chip, loop && x.chipOn]}>
          <Text style={{ fontWeight: '700', fontSize: 13, color: loop ? C.white : C.ink }}>{loop ? 'On' : 'Off'}</Text></Press>
      </View>
      {backing && <View style={x.row}>
        <Text style={x.lbl}>Guitar</Text>
        <Press selected={withBacking} onPress={toggleBacking} label="Guitar backing" style={[x.chip, withBacking && x.chipOn]}>
          <Text style={{ fontWeight: '700', fontSize: 13, color: withBacking ? C.white : C.ink }}>{withBacking ? 'Backing on' : 'Backing off'}</Text></Press>
      </View>}
      {[...problems, ...b.warnings].map(w => <Text key={w} style={x.warn}>{w}</Text>)}
      <Text style={x.note}>Test material from Guitar Pro, converted by the scripts in scripts/. Not lesson content.</Text>
    </ScrollView>
    <Bar><Btn kind="primary" play={!playing} title={playing ? 'Stop' : 'Play break'} disabled={problems.length > 0} onPress={playing ? stop : start} /></Bar>
  </View>;
}

const x = StyleSheet.create({
  where: { fontSize: 14, fontWeight: '600', color: C.ink, marginHorizontal: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  lbl: { fontSize: 13, fontWeight: '800', color: C.ink2, marginRight: 2 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 2, borderColor: C.line, backgroundColor: C.card },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  warn: { fontSize: 13, color: C.rustd },
  note: { fontSize: 12.5, color: C.ink2 },
});
