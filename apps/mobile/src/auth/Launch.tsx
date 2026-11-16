// Launch: the mascot tunes up to open G, plucking each open string as its sound loads, so first taps sound instantly.
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { C, DISPLAY } from '../learn/theme';
import { Status } from '../learn/chrome';
import { Mascot } from '../learn/ui';
import { loadSample, play } from '../learn/audio';
import { NAMES, TUNING, ord, pitch, sharp } from '../learn/music';

const W = 300, TOP = 14, GAP = 17, NUT = 26, LEN = W - NUT - 6, F = 12;
const AnimatedLine = Animated.createAnimatedComponent(Line);
const gx = (f: number) => NUT + LEN * (1 - Math.pow(2, -f / 12)) / (1 - Math.pow(2, -F / 12)), gy = (k: number) => TOP + (k - 1) * GAP;
// The same slate neck as the lesson fretboard: the board steps up below fret 5, where the short 5th string starts.
const BT = TOP - 8, BB = gy(5) + 8, NOTCH = (gy(4) + gy(5)) / 2, CUT = gx(4) + 0.75 * (gx(5) - gx(4)), RIGHT = W - 2;
const BOARD = `M${NUT} ${BT}H${RIGHT}V${BB - 5}Q${RIGHT} ${BB} ${RIGHT - 5} ${BB}H${CUT}L${gx(4)} ${NOTCH}H${NUT}Z`;
const MID = (f: number) => (f < 5 ? (BT + NOTCH) / 2 : (BT + BB) / 2);

export function Launch({ onDone, ready }: { onDone: () => void; ready: boolean }) {
  const [state, setState] = useState<Record<number, 'tuning' | 'tuned'>>({}), [status, setStatus] = useState('Tuning up to open G…'), [finished, setFinished] = useState(false);
  const bob = useRef(new Animated.Value(0)).current, fade = useRef(new Animated.Value(1)).current, vib = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.timing(bob, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }), Animated.timing(bob, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true })]));
    const v = Animated.loop(Animated.sequence([Animated.timing(vib, { toValue: 1, duration: 45, useNativeDriver: false }), Animated.timing(vib, { toValue: 0, duration: 45, useNativeDriver: false })]));
    a.start(); v.start();
    let live = true;
    (async () => {
      const fast = await AccessibilityInfo.isReduceMotionEnabled().catch(() => false), wait = (ms: number) => new Promise(r => setTimeout(r, ms));
      const jobs: Record<number, Promise<boolean>> = {};
      const midi = (k: number) => pitch(k, TUNING[k].start).midi;
      for (const k of [5, 4, 3, 2, 1]) jobs[k] = loadSample('banjo', midi(k)).then(() => true, () => false);
      let failed = 0;
      for (const k of [5, 4, 3, 2, 1]) {
        if (!live) return;
        setState(s => ({ ...s, [k]: 'tuning' })); setStatus(`Tuning the ${ord(k)} string…`);
        const [ok] = await Promise.all([jobs[k], wait(fast ? 120 : 340)]);
        if (!ok) failed++;
        // Each string sounds as it comes into tune: g, D, G, B, D.
        else if (live) void play('banjo', midi(k));
        setState(s => ({ ...s, [k]: 'tuned' }));
      }
      if (!live) return;
      setStatus(failed ? 'Some sounds didn\'t load. They\'ll retry when you tap.' : 'In tune. Open G.');
      await wait(failed ? 1600 : fast ? 200 : 550);
      if (live) setFinished(true);
    })();
    return () => { live = false; a.stop(); v.stop(); };
  }, []);
  // Leave once the sounds are ready and the account has been checked.
  useEffect(() => { if (finished && ready) Animated.timing(fade, { toValue: 0, duration: 400, useNativeDriver: true }).start(() => onDone()); }, [finished, ready]);
  return <Animated.View style={[StyleSheet.absoluteFill, l.wrap, { opacity: fade }]} accessibilityRole="progressbar" accessibilityLabel={status}>
    <Status bg={C.mustard} />
    <Animated.View style={{ transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }, { rotate: bob.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-2deg'] }) }] }}>
      <Mascot pose="banjo" size={200} />
    </Animated.View>
    <Text style={l.word}>BanjoBrain</Text>
    <Svg width={W} height={96} viewBox={`0 0 ${W} 96`}>
      <Defs>
        <LinearGradient id="launchBoard" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={C.boardTop} /><Stop offset="0.55" stopColor={C.boardMid} /><Stop offset="1" stopColor={C.boardBottom} />
        </LinearGradient>
      </Defs>
      <Path d={BOARD} fill="url(#launchBoard)" />
      {Array.from({ length: F + 1 }, (_, f) => <G key={f}>
        <Line x1={gx(f)} y1={BT} x2={gx(f)} y2={f < 5 ? NOTCH : BB} stroke={C.fretHi} strokeOpacity={0.65} strokeWidth={2.2} />
        <Line x1={gx(f) - 0.7} y1={BT} x2={gx(f) - 0.7} y2={f < 5 ? NOTCH : BB} stroke={C.fretLo} strokeOpacity={0.45} strokeWidth={0.8} />
      </G>)}
      {[3, 5, 7, 10].map(f => <Circle key={f} cx={(gx(f - 1) + gx(f)) / 2} cy={MID(f)} r={2.8} fill={C.inlay} opacity={0.95} />)}
      {[-1, 1].map(k => <Circle key={`12${k}`} cx={(gx(11) + gx(12)) / 2} cy={MID(12) + k * 1.27 * GAP} r={2.8} fill={C.inlay} opacity={0.95} />)}
      {[1, 2, 3, 4, 5].map(k => {
        // Strings start dim, turn rust while they're tuned, then ring out light once in tune.
        const x0 = k === 5 ? gx(5) : NUT, yy = gy(k), s = state[k], col = s === 'tuning' ? C.rust : C.string, op = s ? 0.92 : 0.35;
        return [
          <Line key={`l${k}`} x1={x0} y1={yy} x2={RIGHT} y2={yy} stroke={col} strokeOpacity={op} strokeWidth={1.6} strokeLinecap="round" />,
          s === 'tuning' ? <AnimatedLine key={`v${k}`} x1={x0} y1={yy - 1.6} x2={RIGHT} y2={yy - 1.6} stroke={col} strokeWidth={1.6} opacity={vib.interpolate({ inputRange: [0, 1], outputRange: [0, 0.85] })} /> : null,
          k === 5 ? <Circle key={`p${k}`} cx={x0} cy={yy} r={3.4} fill={C.boardInk} stroke={C.boardBottom} strokeWidth={1} /> : null,
          s === 'tuned' ? <SvgText key={`t${k}`} x={(k === 5 ? gx(4) : NUT) - 8} y={yy + 4} textAnchor="end" fontSize={10.5} fontWeight="800" fill={C.ink}>{k === 5 ? 'g' : sharp(NAMES[TUNING[k].midi % 12])}</SvgText> : null,
        ];
      })}
    </Svg>
    <Text accessibilityLiveRegion="polite" style={l.status}>{status}</Text>
  </Animated.View>;
}
const l = StyleSheet.create({
  wrap: { backgroundColor: C.mustard, alignItems: 'center', justifyContent: 'center', gap: 6, paddingBottom: 40 },
  word: { fontFamily: DISPLAY, fontSize: 50, lineHeight: 56, color: C.ink, marginTop: 4, marginBottom: 22 },
  status: { marginTop: 14, minHeight: 20, fontSize: 15, fontWeight: '700', color: C.ink, textAlign: 'center' },
});
