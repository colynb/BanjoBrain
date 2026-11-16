import { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse, Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, chunky, onColor, shade, softOn } from './theme';
import { CHAPTER_ICON, FlagIcon, ForkIcon } from './icons';
import { Btn, Display, Mascot, POSES, Press } from './ui';
import { Status, Tile, type Nav } from './chrome';
import { CH, LESSONS } from './chapters';
import { S } from './store';
import { NUMW, cap } from './music';
import { showTune } from './sheets';

export function Scene({ height = 190, bubble, mascotSize = 150 }: { height?: number; bubble: string; mascotSize?: number }) {
  return <View style={{ height, borderRadius: 22, overflow: 'hidden', marginTop: 22 }}>
    <Svg width="100%" height="100%" viewBox="0 0 360 190" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
      <Rect width={360} height={190} fill="#D3E0DE" />
      <Path d="M0 120 C70 95 130 92 200 104 S310 92 360 84 V190 H0Z" fill="#9DB79C" />
      <Path d="M0 150 C80 128 150 130 230 140 S320 128 360 124 V190 H0Z" fill="#46684B" />
      <Path d="M0 172 C90 162 200 164 360 170 V190 H0Z" fill="#DCB070" />
    </Svg>
    <Mascot pose="point" size={mascotSize} style={{ position: 'absolute', left: 6, bottom: 4 }} />
    <View style={h.bubble}><Text style={{ fontSize: 17, lineHeight: 23, color: C.ink }}>{bubble}</Text></View>
  </View>;
}

// "Your path": round chapter buttons along a dashed trail that winds left and right down the page.
// Buttons are wider than tall, like a coin seen at a slight angle; the edge underneath is a little deeper to match.
const NW = 90, NH = 70, LIP = 8, RING = 6, ROW = 128;
// A true oval needs SVG: rounded corners on a wide box only make a pill. The darker oval below is the raised edge.
function Coin({ bg, icon, ring, label, onPress }: { bg: string; icon: string; ring: boolean; label: string; onPress: () => void }) {
  const p = ring ? RING : 0, W = NW + 2 * p, H = NH + LIP + 2 * p, I = CHAPTER_ICON[icon as keyof typeof CHAPTER_ICON];
  return <Press onPress={onPress} label={label} style={{ width: W, height: H }}>
    <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
      {ring && <Ellipse cx={W / 2} cy={H / 2} rx={W / 2 - 1.5} ry={H / 2 - 1.5} stroke={C.mustard} strokeWidth={2.5} fill="none" />}
      <Ellipse cx={W / 2} cy={p + LIP + NH / 2} rx={NW / 2} ry={NH / 2} fill={shade(bg, 0.48)} />
      <Ellipse cx={W / 2} cy={p + NH / 2} rx={NW / 2} ry={NH / 2} fill={bg} />
    </Svg>
    <View style={{ position: 'absolute', left: p, top: p, width: NW, height: NH, alignItems: 'center', justifyContent: 'center' }}>{I && <I size={42} />}</View>
  </Press>;
}
function Trail({ nav, current }: { nav: Nav; current: string }) {
  const [w, setW] = useState(0), x = (i: number) => (i % 2 ? w * 0.74 : w * 0.26), y = (i: number) => ROW * i + NH / 2 + 6;
  // Each leg is a smooth S: leave a node heading down, arrive at the next one heading down.
  const d = CH.map((_, i) => (i ? `C ${x(i - 1)} ${y(i - 1) + ROW * 0.85} ${x(i)} ${y(i) - ROW * 0.85} ${x(i)} ${y(i)}` : `M ${x(0)} ${y(0)}`)).join(' ');
  const H = y(CH.length - 1) + NH / 2 + 40;
  return <View style={{ height: H }} onLayout={e => setW(e.nativeEvent.layout.width)}>
    {w > 0 && <>
      <Svg width={w} height={H} style={StyleSheet.absoluteFill}>
        <Path d={`${d} L ${x(CH.length - 1)} ${H}`} stroke={C.line} strokeWidth={5} strokeDasharray="2 12" strokeLinecap="round" fill="none" />
      </Svg>
      {CH.map((ch, i) => {
        const right = i % 2 === 1, here = ch.id === current;
        // Center the colored circle (not the circle plus its edge) on the trail.
        const pad = here ? RING : 0, rowH = NH + LIP + 2 * pad;
        return <View key={ch.id} style={{ position: 'absolute', top: y(i) + LIP / 2 - rowH / 2, left: 0, right: 0, height: rowH, flexDirection: right ? 'row-reverse' : 'row', alignItems: 'center' }}>
          <View style={{ width: (right ? w - x(i) : x(i)) - NW / 2 - pad }} />
          <Coin bg={ch.bg} icon={ch.icon} ring={here} label={`Chapter ${i + 1}: ${ch.title}`} onPress={() => nav.go(ch.id)} />
          <Press onPress={() => nav.go(ch.id)} label={ch.title} style={{ flex: 1, paddingHorizontal: 14, alignItems: right ? 'flex-end' : 'flex-start' }}>
            <Text style={[h.nodeNum, here && { color: C.rust }]}>{here ? 'You are here' : `Chapter ${i + 1}`}</Text>
            <Text style={[h.nodeTitle, right && { textAlign: 'right' }]}>{ch.title}</Text>
          </Press>
        </View>;
      })}
    </>}
  </View>;
}

const greeting = () => { const hr = new Date().getHours(); return hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'; };
export function HomeScreen({ nav, firstName, initials }: { nav: Nav; firstName?: string | null; initials: string }) {
  const insets = useSafeAreaInsets();
  const c = CH.find(x => x.id === S.last) ?? CH[0], L = LESSONS[c.id], st = S[L.state].step as number, inLesson = st > 0 && st <= L.steps.length;
  const sub = inLesson ? `Step ${st} of ${L.steps.length} · ${L.steps[st - 1].t}` : c.sub, fg = onColor(c.bg);
  return <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 28 + insets.bottom }} showsVerticalScrollIndicator={false}>
    <Status bg={C.forest} />
    <View style={[h.top, { paddingTop: 600 + 10 + insets.top }]}>
      <View style={h.topbar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={h.mascotAv}><Image source={POSES.wave} style={{ position: 'absolute', width: 84, height: 84, left: -16, top: -2 }} resizeMode="contain" accessible={false} /></View>
          <View><Text style={{ fontSize: 15.5, fontWeight: '600', color: C.sage }}>{firstName ? `${greeting()},` : 'Welcome back'}</Text><Text style={{ fontSize: 20.5, fontWeight: '800', color: C.cream }}>{firstName ? `${firstName}!` : `${greeting()}!`}</Text></View>
        </View>
        <Press onPress={() => nav.push('account')} label="Account" style={h.avatar}><Text style={{ color: C.ink, fontWeight: '800', fontSize: 17 }}>{initials}</Text></Press>
      </View>
      <Text style={[h.eyebrow, { marginTop: 22, color: C.mustard }]}>Your banjo knowledge base</Text>
      <Display size={42} style={{ lineHeight: 44, marginTop: 6, marginBottom: 10, color: C.cream }}>Learn your banjo.</Display>
      <Text style={h.lede}>{cap(NUMW[CH.length])} short chapters, from “what does a fret do?” to building any chord, anywhere on the neck.</Text>
    </View>
    <View style={{ paddingHorizontal: 16 }}>
      <Press onPress={() => nav.go(c.id)} style={[h.hero, { backgroundColor: c.bg, borderBottomColor: shade(c.bg, 0.32) }]} label={`Jump back in: ${c.title}`}>
        <Text style={[h.eyebrow, { color: fg }]}>Jump back in</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, marginBottom: 16 }}><Tile bg={shade(c.bg, 0.18)} icon={c.icon} size={56} /><View style={{ flex: 1 }}><Text style={{ fontSize: 22, fontWeight: '800', color: fg }}>{c.title}</Text><Text style={{ fontSize: 18.5, color: softOn(c.bg), marginTop: 3 }}>{sub}</Text></View></View>
        <View pointerEvents="none"><Btn kind="light" color={c.bg === C.mustard ? C.ink : c.bg} title={inLesson ? 'Continue' : 'Start'} onPress={() => {}} style={{ flex: 0 }} /></View>
      </Press>
      <Press onPress={showTune} style={[h.card, h.row, { marginTop: 14 }]}>
        <View style={[h.tile, { backgroundColor: C.mustard }]}><ForkIcon /></View>
        <View style={{ flex: 1 }}><Text style={h.rowB}>Tune your banjo first</Text><Text style={h.rowSub}>These lessons use open G tuning</Text></View><Text style={h.chev}>›</Text>
      </Press>
      <Press onPress={() => nav.push('recipes')} style={[h.card, h.row, { marginTop: 12 }]}>
        <Tile bg={C.rust} icon="triad" size={48} />
        <View style={{ flex: 1 }}><Text style={h.rowB}>Chord recipes</Text><Text style={h.rowSub}>Make minor, 7th or dim chords</Text></View><Text style={h.chev}>›</Text>
      </Press>
      <View style={h.sectionT}><Text style={{ fontSize: 20.5, fontWeight: '800', color: C.ink }}>Your path</Text><Text style={{ fontSize: 17, fontWeight: '600', color: C.ink2 }}>Start anywhere</Text></View>
      <View style={{ gap: 12 }}>
        <Trail nav={nav} current={c.id} />
        <View style={h.goal}><View style={h.flag}><FlagIcon color={C.ink} /></View><View style={{ flex: 1 }}><Text style={{ fontSize: 14, color: C.sage, fontWeight: '700' }}>Where this leads</Text><Text style={{ fontSize: 18.5, fontWeight: '800', color: C.cream }}>Play any chord, anywhere on the neck</Text></View></View>
      </View>
      <Scene bubble="Tap the fretboard or the piano any time to hear a note." />
    </View>
  </ScrollView>;
}

const h = StyleSheet.create({
  top: { backgroundColor: C.forest, marginTop: -600, paddingHorizontal: 16, paddingBottom: 58, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, marginBottom: -40 },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mascotAv: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.mustard, borderWidth: 2.5, borderColor: C.cream, overflow: 'hidden' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.mustard, borderBottomWidth: 4, borderBottomColor: shade(C.mustard, 0.3), alignItems: 'center', justifyContent: 'center' },
  eyebrow: { fontSize: 14, fontWeight: '800', letterSpacing: 0.9, textTransform: 'uppercase', color: C.ink },
  lede: { fontSize: 19.5, lineHeight: 27, color: C.sage },
  hero: { padding: 16, borderRadius: 24, borderWidth: 4, borderColor: C.cream, borderBottomWidth: 9 },
  card: { backgroundColor: C.card, borderRadius: 18, ...chunky },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  tile: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowB: { fontSize: 20, fontWeight: '800', color: C.ink, marginTop: 1 },
  rowSub: { fontSize: 18, color: C.ink2, marginTop: 2 },
  chev: { fontSize: 25, fontWeight: '700', color: C.ink },
  sectionT: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 26, marginBottom: 12, marginHorizontal: 2 },
  nodeNum: { fontSize: 13.5, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase', color: C.ink2 },
  nodeTitle: { fontSize: 18.5, fontWeight: '800', color: C.ink, marginTop: 1 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: C.ink },
  flag: { width: 48, height: 48, borderRadius: 14, backgroundColor: C.mustard, alignItems: 'center', justifyContent: 'center' },
  bubble: { position: 'absolute', right: 14, top: 18, width: 200, backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12 },
});
