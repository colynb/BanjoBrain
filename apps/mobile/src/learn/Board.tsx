import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View, type GestureResponderEvent, type ScrollViewInstance } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { C } from './theme';
import { MAX_FRET, NECK_L, NAMES, pitch, sharp, flat, alias } from './music';
import { loadSample, onSound, play } from './audio';

export type Mark = { s: number; f: number; label?: string; fill?: string; text?: string; target?: boolean; ghost?: boolean; r?: number; ring?: boolean; pulse?: boolean; faded?: boolean }; // faded: a supporting note, drawn see-through until it sounds
// Tab marks, drawn the way Guitar Pro does: a slur arc (no new pick) and/or a slide line between two notes on one
// string, labelled H, P or sl.; or, with `bend`, a curved arrow up from a single note labelled full, ½ or ¼.
export type Arc = { s: number; from: number; to: number; label: string; name: string; slur?: boolean; slide?: boolean; bend?: boolean };
export type BoardHandle = { scrollToFret: (f: number, force?: boolean) => void; scrollFretToLeft: (f: number) => void };

const GAP = 31, TOP = 36, OPEN = 38, NUT = OPEN + 10, TO = MAX_FRET;
const g = (f: number) => 1 - Math.pow(2, -f / 12);

const LIT_MS = 420;

// The one fretboard every screen uses: a horizontally scrolling open–22 neck. A tap on any string and fret plays that
// note and shows it fading out here, on every screen; `onTap` only adds what a screen does with the tap (coaching, picks).
export const Board = forwardRef<BoardHandle, { marks: Mark[]; arcs?: Arc[]; hl?: number | null; neckL?: number; onTap?: (s: number, f: number) => void; tapKey?: number }>(
  function Board({ marks, arcs = [], hl = null, neckL = NECK_L, onTap, tapKey }, ref) {
    const geo = useMemo(() => {
      const wx = (f: number) => NUT + neckL * g(f) / g(TO), W = wx(TO) + 14, y = (s: number) => TOP + (s - 1) * GAP, H = y(5) + 24;
      const cx = (f: number) => (f === 0 ? OPEN / 2 + 3 : (wx(f - 1) + wx(f)) / 2);
      const mx = (s: number, f: number) => (f === 0 ? OPEN / 2 + 3 : s === 5 && f === 5 ? wx(5) : cx(f));
      return { wx, W, y, H, cx, mx };
    }, [neckL]);
    const { wx, W, y, H, cx, mx } = geo;
    const sc = useRef<ScrollViewInstance>(null), view = useRef({ x: 0, w: 0 });
    const scrollTo = (x: number) => { const max = Math.max(0, W - view.current.w); sc.current?.scrollTo({ x: Math.max(0, Math.min(max, x)), animated: true }); };
    const scrollToFret = (f: number, force?: boolean) => {
      const x = (cx(Math.floor(f)) + cx(Math.ceil(f))) / 2, v = view.current;
      if (!v.w) return;
      if (force || !(x > v.x + 30 && x < v.x + v.w - 30)) scrollTo(x - v.w / 2);
    };
    useImperativeHandle(ref, () => ({ scrollToFret, scrollFretToLeft: f => scrollTo(cx(f) - 46) }));
    // After a tap near either edge, slide a fret or two so the next frets show.
    const nudge = (f: number) => {
      const v = view.current, x0 = f === 0 ? 0 : wx(f - 1), w = f === 0 ? NUT : wx(f) - wx(f - 1), room = w * 1.6;
      if (x0 + w + room > v.x + v.w) scrollTo(x0 + w + room - v.w);
      else if (f > 0 && x0 - room < v.x) scrollTo(x0 - room);
    };
    const hit = (e: GestureResponderEvent) => {
      const { locationX: x, locationY: yy } = e.nativeEvent;
      const s = Math.max(1, Math.min(5, Math.round((yy - TOP) / GAP) + 1));
      let f = 0;
      if (x >= NUT) { f = 1; while (f < TO && wx(f) < x) f++; }
      if (s === 5) { if (Math.abs(x - wx(5)) <= 13) f = 5; else if (f <= 5) return; }
      // Nudge first: if the lesson then scrolls to its next target, that scroll wins.
      nudge(f); const m = pitch(s, f).midi; void play('banjo', m); showTap(s, f, m); onTap?.(s, f);
    };
    // Pulsing targets and the ring on the tapped note
    const pulse = useRef(new Animated.Value(0)).current, ring = useRef(new Animated.Value(1)).current;
    useEffect(() => { const a = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 550, easing: Easing.inOut(Easing.ease), useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 550, easing: Easing.inOut(Easing.ease), useNativeDriver: true })])); a.start(); return () => a.stop(); }, [pulse]);
    useEffect(() => { ring.setValue(0); Animated.timing(ring, { toValue: 1, duration: 500, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); }, [tapKey, ring]);
    // Any dot whose note is sounding lights up for a moment, whatever started the sound (a play button, a strum, a tap, a piano key).
    const [lit, setLit] = useState<number[]>([]), glow = useRef(new Animated.Value(1)).current;
    // A tapped spot with no dot of its own shows a note dot that stays while the sample rings, then fades.
    const [tapped, setTapped] = useState<{ s: number; f: number; k: number } | null>(null), tapFade = useRef(new Animated.Value(0)).current;
    function showTap(s: number, f: number, m: number) {
      setTapped(t => ({ s, f, k: (t?.k ?? 0) + 1 }));
      tapFade.stopAnimation(); tapFade.setValue(1);
      void loadSample('banjo', m).then(b => b.duration, () => 2).then(d =>
        // Stay solid while the note rings, then fade out over half the note's length.
        Animated.sequence([Animated.delay(d * 1000), Animated.timing(tapFade, { toValue: 0, duration: d * 500, easing: Easing.in(Easing.quad), useNativeDriver: true })]).start());
    }
    useEffect(() => onSound(m => {
      setLit(l => [...l, m]); glow.setValue(0);
      Animated.timing(glow, { toValue: 1, duration: 500, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
      setTimeout(() => setLit(l => { const i = l.indexOf(m); return i < 0 ? l : [...l.slice(0, i), ...l.slice(i + 1)]; }), LIT_MS);
    }), [glow]);
    const isLit = (m: Mark) => !m.ghost && !m.target && lit.includes(pitch(m.s, m.f).midi);
    const targets = marks.filter(m => m.target), dots = marks.filter(m => !m.target);
    // Dots shrink to fit the narrow frets high up the neck.
    const rad = (s: number, f: number, r = 13) => Math.min(r, ((f > 0 && !(s === 5 && f === 5) ? wx(f) - wx(f - 1) : 99) - 3) / 2);
    // Slate board, as in the brand fretboard art: its lower edge steps up below fret 5, where the short 5th string starts,
    // so frets 1-4 stop between strings 4 and 5. Banjo inlays (3, 5, 7, 10, 12, 15, 17, 19, 22), centred on the board.
    const top = TOP - 15, bot = y(5) + 15, notch = (y(4) + y(5)) / 2, cut = wx(4) + 0.75 * (wx(5) - wx(4)), right = wx(TO) + 8, cr = 9;
    const board = `M0 ${top}H${right}V${bot - cr}Q${right} ${bot} ${right - cr} ${bot}H${cut}L${wx(4)} ${notch}H0Z`;
    const mid = (f: number) => (f < 5 ? (top + notch) / 2 : (top + bot) / 2), twelve = 1.27 * GAP;
    const inlays = [3, 5, 7, 10, 15, 17, 19, 22];
    return <View style={st.wrap}>
      <ScrollView ref={sc} horizontal showsHorizontalScrollIndicator={false} scrollEventThrottle={32}
        onLayout={e => { view.current.w = e.nativeEvent.layout.width; }} onScroll={e => { view.current.x = e.nativeEvent.contentOffset.x; }}>
        <Pressable onPress={hit} accessibilityRole="adjustable" accessibilityLabel="Banjo fretboard, open to fret 22. Tap a string and fret to hear it."
          accessibilityHint={[...dots.filter(m => !m.ghost && m.label).map(m => `${m.label} on string ${m.s}, ${m.f ? `fret ${m.f}` : 'open'}`), ...arcs.map(a => a.name)].join('. ') || undefined}>
          <Svg width={W} height={H}>
            <Defs>
              <LinearGradient id="boardGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={C.boardTop} /><Stop offset="0.55" stopColor={C.boardMid} /><Stop offset="1" stopColor={C.boardBottom} />
              </LinearGradient>
            </Defs>
            <Path d={board} fill="url(#boardGrad)" />
            {hl != null && <Rect x={0} y={y(hl) - GAP / 2} width={right} height={GAP} fill={C.white} opacity={0.1} />}
            {Array.from({ length: TO + 1 }, (_, f) => <G key={f}>
              <Line x1={wx(f)} x2={wx(f)} y1={top} y2={f < 5 ? notch : bot} stroke={C.fretHi} strokeOpacity={0.65} strokeWidth={3.5} />
              <Line x1={wx(f) - 1} x2={wx(f) - 1} y1={top} y2={f < 5 ? notch : bot} stroke={C.fretLo} strokeOpacity={0.45} strokeWidth={1} />
            </G>)}
            {inlays.map(f => <Circle key={f} cx={cx(f)} cy={mid(f)} r={5} fill={C.inlay} opacity={0.95} />)}
            {[-1, 1].map(k => <Circle key={k} cx={cx(12)} cy={mid(12) + k * twelve} r={5} fill={C.inlay} opacity={0.95} />)}
            <SvgText x={OPEN / 2 + 3} y={TOP - 20} fontSize={11} textAnchor="middle" fill={C.ink2}>open</SvgText>
            {Array.from({ length: TO }, (_, i) => <SvgText key={i} x={cx(i + 1)} y={TOP - 20} fontSize={11} fontWeight="600" textAnchor="middle" fill={C.ink2}>{i + 1}</SvgText>)}
            {[1, 2, 3, 4].map(s => <Line key={s} x1={0} x2={right} y1={y(s)} y2={y(s)} stroke={C.string} strokeOpacity={0.92} strokeWidth={hl === s ? 3 : 2} strokeLinecap="round" />)}
            <Line x1={wx(5)} x2={right} y1={y(5)} y2={y(5)} stroke={C.string} strokeOpacity={0.92} strokeWidth={2} strokeLinecap="round" />
            {/* The 5th string's peg at fret 5, where the short string starts. */}
            <Rect x={wx(5) - 4} y={y(5) - 8} width={8} height={16} rx={3} fill={C.boardInk} stroke={C.boardBottom} strokeWidth={1} />
            {dots.map((m, i) => {
              const x = mx(m.s, m.f), yy = y(m.s);
              // Ghosts get a light rim so navy and grey ones still show on the slate board.
              if (m.ghost) return <G key={`g${i}`} opacity={0.75}><Circle cx={x} cy={yy} r={7} fill={C.boardInk} /><Circle cx={x} cy={yy} r={5} fill={m.fill} /></G>;
              const on = isLit(m), r = rad(m.s, m.f, (m.r || 13) + (on ? 3 : 0)), fs = Math.min((m.label || '').length > 2 ? 10 : 13, r);
              // A sounding note swaps to a white center with its own color as the outline and label.
              return <G key={`d${i}`} opacity={m.faded && !on ? 0.45 : 1}>
                <Circle cx={x} cy={yy} r={r + 2} fill={on ? m.fill : C.white} />
                <Circle cx={x} cy={yy} r={on ? r - 1.5 : r} fill={on ? C.white : m.fill} />
                {!!m.label && <SvgText x={x} y={yy + fs * 0.35} fontSize={fs} fontWeight="800" textAnchor="middle" fill={on ? m.fill : m.text || C.white}>{m.label}</SvgText>}
              </G>;
            })}
            {arcs.map((a, i) => {
              const yy = y(a.s), x1 = mx(a.s, a.from), x2 = mx(a.s, a.to), r1 = rad(a.s, a.from), r2 = rad(a.s, a.to);
              // Marks that rise above the board (1st string) stay dark on the card; the rest are light on the slate.
              const ink = yy - Math.max(r1, r2) - 14 < top ? C.ink : C.boardInk;
              if (a.bend) {
                const sx = x1 + r1 + 2, tip = yy - r1 - 14, ex = sx + 10;
                return <G key={`a${i}`}>
                  <Path d={`M ${sx} ${yy} Q ${ex} ${yy} ${ex} ${tip}`} stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round" />
                  <Path d={`M ${ex - 4} ${tip + 5} L ${ex} ${tip} L ${ex + 4} ${tip + 5}`} stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  <SvgText x={ex} y={tip - 4} fontSize={11} fontWeight="800" textAnchor="middle" fill={ink}>{a.label}</SvgText>
                </G>;
              }
              const dir = Math.sign(x2 - x1) || 1, rise = a.to > a.from ? -5 : 5, mid = (x1 + x2) / 2, peak = yy - Math.max(r1, r2) - 9;
              return <G key={`a${i}`}>
                {a.slide && <Line x1={x1 + dir * (r1 + 3)} y1={yy - rise} x2={x2 - dir * (r2 + 3)} y2={yy + rise} stroke={C.boardInk} strokeWidth={2.4} strokeLinecap="round" />}
                {a.slur && <Path d={`M ${x1} ${yy - r1 + 2} Q ${mid} ${peak - 6} ${x2} ${yy - r2 + 2}`} stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round" />}
                <SvgText x={mid} y={peak - 4} fontSize={11} fontWeight="800" textAnchor="middle" fill={ink}>{a.label}</SvgText>
              </G>;
            })}
          </Svg>
          {tapped && !dots.some(d => !d.ghost && d.s === tapped.s && d.f === tapped.f) && (() => {
            const r = rad(tapped.s, tapped.f) + 2, n = sharp(pitch(tapped.s, tapped.f).name), fs = Math.min(n.length > 1 ? 11 : 13, r);
            return <Animated.View key={`tap${tapped.k}`} pointerEvents="none" style={[st.tap, { width: 2 * r, height: 2 * r, borderRadius: r, left: mx(tapped.s, tapped.f) - r, top: y(tapped.s) - r, opacity: tapFade }]}>
              <Text style={[st.tapText, { fontSize: fs }]}>{n}</Text>
            </Animated.View>;
          })()}
          {/* Targets and the tap ring sit above the dots as native animations, so they always pulse and stay visible. */}
          {dots.filter(isLit).map((m, i) => <Animated.View key={`p${i}`} pointerEvents="none" style={[st.ring, { borderColor: m.fill, left: mx(m.s, m.f) - 30, top: y(m.s) - 30, opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.95, 0] }), transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [1 / 3, 1] }) }] }]} />)}
          {dots.filter(m => m.ring && !m.ghost).map((m, i) => <Animated.View key={`r${i}`} pointerEvents="none" style={[st.ring, { left: mx(m.s, m.f) - 30, top: y(m.s) - 30, opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.95, 0] }), transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1 / 3, 1] }) }] }]} />)}
          {targets.map((m, i) => { const covered = dots.some(d => !d.ghost && d.s === m.s && d.f === m.f);
            return <Animated.View key={`t${i}`} pointerEvents="none" style={[st.target, { left: mx(m.s, m.f) - 17, top: y(m.s) - 17, backgroundColor: covered ? 'transparent' : 'rgba(255,255,255,.45)',
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [covered ? 1 : 0.86, covered ? 1.18 : 1.05] }) }] }]} />; })}
        </Pressable>
      </ScrollView>
    </View>;
  });

// One-octave piano from the string's open note. Black keys show both names.
export function Piano({ openMidi, sel, onKey }: { openMidi: number; sel: number | null; onKey: (m: number) => void }) {
  const keys = Array.from({ length: 13 }, (_, i) => openMidi + i), blk = (m: number) => NAMES[m % 12].includes('#'), whites = keys.filter(m => !blk(m)), wc = whites.length;
  return <View style={st.piano}>
    {whites.map(m => <Pressable key={m} accessibilityRole="button" accessibilityLabel={`Piano ${NAMES[m % 12]}`} onPress={() => onKey(m)}
      style={[st.wk, m === sel && st.on, m === whites[wc - 1] && { borderRightWidth: 0 }]}><Text style={[st.wkText, m === sel && { color: C.white }]}>{NAMES[m % 12]}</Text></Pressable>)}
    {keys.filter(blk).map(m => {
      const before = whites.filter(w => w < m).length, n = NAMES[m % 12];
      return <Pressable key={m} accessibilityRole="button" accessibilityLabel={`Piano ${alias(n)}`} onPress={() => onKey(m)}
        style={[st.bk, { left: `${(before - 0.31) / wc * 100}%`, width: `${0.62 / wc * 100}%` }, m === sel && st.on]}>
        <Text style={st.bkText}>{sharp(n)}{'\n'}{flat(n)}</Text></Pressable>;
    })}
  </View>;
}

const st = StyleSheet.create({
  target: { position: 'absolute', width: 34, height: 34, borderRadius: 17, borderWidth: 2.5, borderStyle: 'dashed', borderColor: C.rust },
  tap: { position: 'absolute', backgroundColor: C.cream, borderWidth: 2, borderColor: C.white, alignItems: 'center', justifyContent: 'center' },
  tapText: { color: C.ink, fontWeight: '800' },
  ring: { position: 'absolute', width: 60, height: 60, borderRadius: 30, borderWidth: 3, borderColor: C.white },
  wrap: { backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line, borderRadius: 16, overflow: 'hidden' },
  piano: { position: 'relative', height: 92, marginTop: 10, flexDirection: 'row', borderRadius: 12, overflow: 'hidden', borderWidth: 1.5, borderColor: C.ink, backgroundColor: '#FFFDF8' },
  wk: { flex: 1, backgroundColor: '#FFFDF8', borderRightWidth: 1, borderRightColor: '#D9CFBC', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6 },
  wkText: { fontSize: 12, fontWeight: '700', color: C.ink2 },
  bk: { position: 'absolute', top: 0, height: '58%', backgroundColor: C.ink, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 4 },
  bkText: { color: C.cream, fontSize: 9, fontWeight: '700', lineHeight: 10, textAlign: 'center' },
  on: { backgroundColor: C.rust },
});
