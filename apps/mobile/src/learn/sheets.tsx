import { useEffect, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Btn, Draft, Press, Rich, SheetP, SheetTitle, sheet } from './ui';
import { C, DEGC, degText } from './theme';
import { CapIcon, ForkIcon } from './icons';
import { ScaleStrip, Row } from './widgets';
import { TUNE_GAP, STRUM_GAP, backingOn, loadSample, play, seqCurrent, seqNext, startBacking, strumNotes, wait } from './audio';
import { TUNING, bassOf, chordDef, majorScaleOf, ord, pitch, scaleOnString, spellIn, NAMES, PC, type Pos } from './music';

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return <View style={{ marginTop: 6, marginBottom: 10 }}>
    <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: C.line, paddingVertical: 6 }}>{head.map((h, i) => <Text key={i} style={{ flex: i ? 1.3 : 1, fontSize: 12.5, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase', color: C.ink2 }}>{h}</Text>)}</View>
    {rows.map((r, k) => <View key={k} style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: C.line, paddingVertical: 6 }}>{r.map((c, i) => <Rich key={i} text={c} style={{ flex: i ? 1.3 : 1, fontSize: 16, color: C.ink, paddingRight: 4 }} />)}</View>)}
  </View>;
}
const H = ({ children }: { children: ReactNode }) => <Text style={{ fontSize: 18.5, fontWeight: '800', color: C.ink, marginTop: 4, marginBottom: 8 }}>{children}</Text>;

// Blackberry Blossom: 3 bars of Em (boom-chick), 1 bar of B or B7 as a forward-reverse roll, 2 bars of Em. Em 5-4-5-5, B 4-4-4-4, B7 4-4-4-7.
const BB_EM: Pos[] = [[4, 5], [3, 4], [2, 5], [1, 5]], BB_B: Pos[] = [[4, 4], [3, 4], [2, 4], [1, 4]], BB_B7: Pos[] = [[4, 4], [3, 4], [2, 4], [1, 7]], BB_BPM = 100;
function BlackberryButton({ seven }: { seven: boolean }) {
  const [lit, setLit] = useState(-1);
  useEffect(() => () => { seqNext(); }, []);
  const go = () => {
    const t = seqNext(), bar = (sh: Pos[], root: string, fifth: string) => ({ root: bassOf(root), fifth: bassOf(fifth), chick: sh.map(([s, f]) => pitch(s, f).midi) });
    const sh = seven ? BB_B7 : BB_B, at = (s: number) => pitch(s, sh.find(x => x[0] === s)![1]).midi;
    const roll = { ...bar(sh, 'B', 'F#'), roll: [3, 2, 1, 5, 1, 2, 3, 1].map(s => (s === 5 ? pitch(5, TUNING[5].start).midi : at(s))) };
    const em = bar(BB_EM, 'E', 'B'), toLbl = [0, 0, 0, 1, 2, 2];
    let end: number | null = null, seen = false;
    const clr = setInterval(() => { if (backingOn()) seen = true; else if (seen) { setLit(-1); clearInterval(clr); } }, 150);
    void startBacking([em, em, em, roll, em, em], BB_BPM, b => setLit(toLbl[b]), () => t === seqCurrent() && (end ??= Date.now() + (24 * 60 / BB_BPM - 0.25) * 1000) > Date.now());
  };
  const chords = ['Em', seven ? 'B7' : 'B', 'Em'];
  return <Btn small play playKey={seven ? 'bb7' : 'bb'} title={chords.join(' → ')} onPress={go}>
    <Text style={{ fontWeight: '700', fontSize: 17, color: C.ink }}>{chords.map((c, i) => <Text key={i}><Text style={lit === i ? { backgroundColor: C.rust, color: C.white } : undefined}> {c} </Text>{i < 2 ? '→' : ''}</Text>)}</Text>
  </Btn>;
}

export const INFO: Record<string, () => ReactNode> = {
  blackberry: () => <>
    <SheetTitle>Heard in real tunes: Blackberry Blossom</SheetTitle>
    <SheetP text="Blackberry Blossom is a traditional fiddle tune in G. Its second part leans into E minor, so for a while Em feels like home, and B is its 5 chord. Many players turn that B into a B7. Listen to both: three bars of Em, one bar of B (or B7) as a forward-reverse roll, then two bars of Em." />
    <Row style={{ marginTop: 0, marginBottom: 14 }}><BlackberryButton seven={false} /><BlackberryButton seven /></Row>
    <SheetP text="Listen to the middle chord. B already has D♯, one fret below E. B7 adds A, which drops two frets to G. Two notes leaning in, like the C and F♯ in D7, so landing on Em sounds settled." />
    <SheetP text="It's also a 7 chord landing somewhere other than home. The tune is in G, but B7 points at Em, the chord a 5th below it." />
    <SheetP text="<b>On your banjo</b> (strings 4 to 1): Em 5-4-5-5, B 4-4-4-4, and B7 4-4-4-7. That's the barre plus your pinky three frets up on the 1st string, just like D7 up the neck." />
    <Draft left />
  </>,
  scalenames: () => <>
    <SheetTitle>Scale names, and what bluegrass uses</SheetTitle>
    <SheetP text="A scale's name has two parts: the note it starts on (<b>G</b>) and its type (<b>major</b>). The type is the recipe: which of the 12 notes it keeps. These are the ones you'll hear about most." />
    <Table head={['Type', 'What it keeps', 'Sound']} rows={[['<b>Major</b>', 'The do-re-mi scale: 7 notes', 'Bright, settled'], ['<b>Minor</b>', 'Major with the 3, 6 and 7 one fret lower', 'Darker, sad'], ['<b>Major pentatonic</b>', '5 notes: major\'s 1, 2, 3, 5, 6', 'Open, hard to hit a wrong note'], ['<b>Minor pentatonic</b>', '1, ♭3, 4, 5, ♭7', 'Bluesy'], ['<b>Blues</b>', 'Minor pentatonic plus a ♭5', 'Gritty'], ['<b>Mixolydian</b>', 'Major with a ♭7', 'Major, with a twang'], ['<b>Dorian</b>', 'Minor with a regular 6', 'Minor, but brighter'], ['<b>Chromatic</b>', 'All 12 notes', 'Not a key: the full set']]} />
    <SheetP text="<b>Modes.</b> Mixolydian and Dorian are called modes: the notes of a major scale, started somewhere else. Play G major's notes from D to D and you get D Mixolydian: D E F♯ G A B C. That C is a ♭7, and you'll meet it again in Seventh Chords." />
    <H>What bluegrass leans on</H>
    <SheetP text="<b>Major keys, mostly G, C and D.</b> Open G tuning lets your open strings ring in those keys, and A is easy with a capo." />
    <SheetP text="<b>Major pentatonic.</b> A lot of bluegrass melody and banjo rolls live on 1, 2, 3, 5 and 6. Leaving out the 4 and 7 means those five notes rarely clash with the main chords in the key." />
    <SheetP text="<b>Mixolydian, for twang.</b> Old fiddle tunes like “Old Joe Clark” use the ♭7 for that old-time sound." />
    <SheetP text="<b>Blue notes.</b> From the blues: sliding or hammering from the ♭3 up to the 3. In G, that's B♭ to B: 3rd string, fret 3 to fret 4." />
    <SheetP text="<b>Minor and Dorian, for lonesome songs.</b> Tunes like “Shady Grove” sit in these darker sounds." />
    <SheetP text="<b>Why these?</b> Bluegrass grew out of Appalachian old-time music, which came from British Isles fiddle tunes and ballads, where modes are common. It mixed in gospel and the blues, and its instruments are tuned to ring in a few open keys." />
    <Draft left />
  </>,
  shapes: () => <>
    <SheetTitle>Chord shapes</SheetTitle>
    <SheetP text="Banjo players name chords by the <b>shape</b> your hand makes and where it sits on the neck. There are three movable major shapes, named after the open chords they come from:" />
    <Table head={['Shape', 'Strings 4·3·2·1', 'G at frets']} rows={[['<b>F shape</b>', '1 · 3 · 5 · 1', '5 · 4 · 3 · 5'], ['<b>D shape</b>', '3 · 5 · 1 · 3', '9 · 7 · 8 · 9'], ['<b>Barre</b>', '5 · 1 · 3 · 5', '12 across']]} />
    <SheetP text="Leave out the 4th string and it's still the same shape." />
    <SheetP text="<b>The part worth remembering:</b> play G open (that's a barre too: the nut holds down every string at once, like one big finger), then the F shape at fret 5, the D shape at fret 9 and the barre at fret 12. That's one chord climbing the whole neck, and the same three shapes in the same order work for every major chord." />
    <SheetP style={{ color: C.ink2, fontSize: 15.5 }} text="<b>Theory-book note:</b> you may see these called root position, first inversion and second inversion. Those names come from which chord note sounds lowest, so they can change when you leave out a string even though your hand hasn't moved. You don't need them to play." />
    <Draft left />
  </>,
  lesson: () => <><SheetTitle>How this lesson works</SheetTitle>
    <SheetP text="Each step asks for one thing. The pulsing circle shows where to tap." />
    <SheetP text="Continue always works, and the bars at the top jump to any step. Nothing is scored." /></>,
  notes: () => <><SheetTitle>How this page works</SheetTitle><SheetP text="Pick a note and every place it lives lights up. Swipe the neck to see them all. Turn “Show all” off to hunt for it yourself." /></>,
  scales: () => <><SheetTitle>How this page works</SheetTitle>
    <SheetP text="Pick a starting note. The scale climbs one string, 12 frets from that note." />
    <SheetP text="Tap each next note: whole steps skip a fret, half steps go to the next one. With all eight in, the scale plays." /></>,
  chords: () => <><SheetTitle>How this page works</SheetTitle>
    <SheetP text="Tap one note per string, on at least three long strings. When it's a major chord, we name it and its shape." />
    <SheetP text="Tap a note again to lift it, or Start over to clear the neck." /></>,
  frets: () => <><SheetTitle>Why do frets get closer together?</SheetTitle>
    <SheetP text="Each fret shortens the string by the same proportion, about 5.6%. On a shorter string that's a smaller distance, so frets crowd together up the neck." />
    <SheetP text="Twelve frets halve the string, which is exactly one octave higher." /><Draft left /></>,
  seventh: () => <><SheetTitle>How this page works</SheetTitle>
    <SheetP text="Build any major chord, one note per string on at least three strings. Then add its ♭7: swap a doubled note, or the 5, for the note a whole step below the root." />
    <SheetP text="Then tap the progression button (like C → D7 → G) to hear where the 7 wants to go." /><Draft left /></>,
  minor: () => <><SheetTitle>How this page works</SheetTitle>
    <SheetP text="Build any major chord, one note per string on at least three strings. Then change one note to make its minor." /></>,
  fundamentals: () => INFO.lesson(), diatonic: () => INFO.lesson(),
};
export const showInfo = (id: string) => { const f = INFO[id]; if (f) sheet(f()); };

// "Apply what you've learned": the review lives in a sheet so the step stays uncluttered.
const Chip = ({ lab, k }: { lab: string; k: number }) => <Text style={{ backgroundColor: DEGC[k], color: degText(k), fontSize: 12.5, fontWeight: '800' }}> {lab} </Text>;
export function showKnown(root: string, q: 'maj' | 'min') {
  const CD = chordDef(root, q), M = chordDef(root, 'maj');
  const row = (t: ReactNode, d: string, ch: string, key: string) => <View key={key} style={{ paddingVertical: 9, borderBottomWidth: 1, borderColor: C.line }}>
    <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>{t}</Text><Text style={{ fontSize: 15.5, color: C.ink2, marginTop: 1 }}>{d}</Text>
    <Text style={{ fontSize: 12, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase', color: C.rustd, marginTop: 3 }}>{ch}</Text></View>;
  const spelled = (c: ReturnType<typeof chordDef>) => <>{c.name}: {c.sp.map((n, k) => <Text key={k}> <Chip lab={c.lab[k]} k={k} /> {n}</Text>)}</>;
  sheet(<>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}><CapIcon size={20} /><SheetTitle>Apply what you've learned</SheetTitle></View>
    {row('Open strings: D G B D', 'The four long strings, low to high.', 'Fretboard Fundamentals', 'a')}
    {row('1 fret = 1 piano key', 'Every fret is a half step, black keys included.', 'Fretboard Fundamentals', 'b')}
    {row('E–F and B–C: 1 fret', 'No black key between them, so they\'re a half step apart.', 'Fretboard Fundamentals', 'c')}
    {row('Major scale: W W H W W W H', 'Whole, whole, half, whole, whole, whole, half.', 'Understanding Scales', 'd')}
    {row(spelled(M), 'A major chord is notes 1, 3 and 5 of its scale.', 'Building Chords', 'e')}
    {q === 'min' && row(spelled(CD), `Lower the 3 one fret: ${M.sp[1]} becomes ${CD.sp[1]}.`, 'Minor Chords', 'f')}
  </>);
}

// Tune to open G by ear: play each string, then strum.
function TuneSheet() {
  const [on, setOn] = useState<number[]>([]);
  useEffect(() => { [5, 4, 3, 2, 1].forEach(x => void loadSample('banjo', pitch(x, TUNING[x].start).midi).catch(() => {})); return () => { seqNext(); }; }, []);
  const flash = (x: number, ms: number) => { setOn(o => [...o, x]); setTimeout(() => setOn(o => o.filter(y => y !== x)), ms); };
  const one = (x: number) => { void play('banjo', pitch(x, TUNING[x].start).midi); flash(x, 350); };
  const all = () => {
    const t = seqNext();
    [5, 4, 3, 2, 1].forEach((x, i) => setTimeout(() => { if (t !== seqCurrent()) return; void play('banjo', pitch(x, TUNING[x].start).midi); flash(x, 450); }, i * TUNE_GAP));
    setTimeout(() => { if (t !== seqCurrent()) return; [5, 4, 3, 2, 1].forEach((x, i) => setTimeout(() => flash(x, 900 - i * STRUM_GAP), i * STRUM_GAP)); void strumNotes([5, 4, 3, 2, 1].map(x => pitch(x, TUNING[x].start).midi)); }, 5 * TUNE_GAP);
  };
  return <>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}><View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: C.mustard, alignItems: 'center', justifyContent: 'center' }}><ForkIcon /></View><SheetTitle>Tune to open G by ear</SheetTitle></View>
    <SheetP text="Every lesson uses <b>open G tuning</b>. Play a note here, then pluck the same string on your banjo. Turn the peg slowly until the two sound the same." />
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, marginBottom: 14 }}>{([[5, 'g', '5th'], [4, 'D', '4th'], [3, 'G', '3rd'], [2, 'B', '2nd'], [1, 'D', '1st']] as const).map(([s, n, l]) =>
      <Press key={s} onPress={() => one(s)} label={`Play the ${l} string, ${n}`} style={{ flex: 1, height: 66, borderRadius: 12, backgroundColor: on.includes(s) ? C.navy : C.cream, borderWidth: 2, borderColor: on.includes(s) ? C.navy : C.line, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
        <Text style={{ fontSize: 22, fontWeight: '700', color: on.includes(s) ? C.white : C.ink }}>{n}</Text><Text style={{ fontSize: 12.5, color: on.includes(s) ? C.sky : C.ink2 }}>{l}</Text></Press>)}</View>
    <Btn kind="primary" play playKey="tuneall" title="Play each string, then strum" onPress={all} style={{ flex: 0 }} />
    <View style={{ marginTop: 14, padding: 12, borderRadius: 14, backgroundColor: C.sage }}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>Listen for the wobble</Text>
      <Text style={{ fontSize: 16, lineHeight: 23, color: C.ink, marginTop: 3 }}>When two notes are close but not quite matched, you'll hear a slow “wah-wah” beating. Turn the peg until it fades away.</Text>
    </View>
  </>;
}
export const showTune = () => sheet(<TuneSheet />);


// "See the scale" for a chord built on the free-play pages: the root's major scale, the chord's notes lit.
export function showScale(rootN: string, sp0: string, q: 'maj' | 'min' | '7', label: string) {
  const nm = majorScaleOf(rootN, sp0), on = scaleOnString(rootN), LET = 'CDEFGAB';
  const b3 = spellIn(LET[(LET.indexOf(sp0[0]) + 2) % 7], NAMES[(PC(rootN) + 3) % 12]), b7 = spellIn(LET[(LET.indexOf(sp0[0]) + 6) % 7], NAMES[(PC(rootN) + 10) % 12]);
  const intro = q === 'min' ? `Your chord, ${label}, uses notes 1 and 5 of this scale, with the 3 one fret lower: ${nm[2]} → ${b3}.`
    : q === '7' ? `Your chord, ${label}, is notes 1, 3 and 5 of this scale, plus the 7 one fret lower: ${nm[6]} → ${b7}.` : `Your chord, ${label}, is notes 1, 3 and 5 of this scale.`;
  const playIt = async () => { const t = seqNext(); for (const f of on.frets) { if (t !== seqCurrent()) return; void play('banjo', pitch(on.s, f).midi); await wait(380); } };
  sheet(<>
    <SheetTitle>{sp0} major scale</SheetTitle>
    <SheetP text={intro} />
    <ScaleStrip style={{ marginBottom: 14, marginTop: 6 }} cells={nm.map((n, i) => ({ name: n, num: String(i + 1), lit: ([0, 2, 4].includes(i) ? i / 2 : undefined) as 0 | 1 | 2 | undefined, mark: (q === 'min' && i === 2) || (q === '7' && i === 6) ? '♭' : undefined }))} />
    <Btn kind="primary" play playKey={`scale-${sp0}`} title={`Play ${sp0} major`} onPress={() => void playIt()} style={{ flex: 0 }} />
    <SheetP style={{ marginTop: 12 }} text={`<b>On your banjo:</b> the ${ord(on.s)} string, ${on.f ? `fret ${on.f}` : 'open'}, then frets ${on.frets.slice(1).join(', ')}.`} />
    <Draft left />
  </>);
}
