import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Pressable, ScrollView, StyleSheet, Text, View, type ImageStyle, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, DISPLAY, EDGE, flat, shade } from './theme';
import { CheckIcon, PlayIcon, TapIcon } from './icons';
import { lastSound } from './audio';


// Poses cut from the mascot sticker sheet. Every image is the same square size with the feet on a
// shared baseline, so poses can be swapped in place without the mascot jumping around.
export const POSES = {
  wave: require('../../assets/mascot/wave.png'),
  point: require('../../assets/mascot/point.png'),
  banjo: require('../../assets/mascot/banjo.png'),
  'thumbs-up': require('../../assets/mascot/thumbs-up.png'),
  cheer: require('../../assets/mascot/cheer.png'),
  run: require('../../assets/mascot/run.png'),
  teach: require('../../assets/mascot/teach.png'),
  think: require('../../assets/mascot/think.png'),
  idea: require('../../assets/mascot/idea.png'),
  read: require('../../assets/mascot/read.png'),
  listen: require('../../assets/mascot/listen.png'),
  rest: require('../../assets/mascot/rest.png'),
};
export type Pose = keyof typeof POSES;

export function Mascot({ pose, size = 150, style }: { pose: Pose; size?: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={POSES[pose]} style={[{ width: size, height: size }, style]} resizeMode="contain" accessible={false} />;
}

// Lesson copy uses a little inline markup (<b>, <em>) carried over from the prototype.
export function Rich({ text, style, boldStyle }: { text: string; style?: StyleProp<TextStyle>; boldStyle?: StyleProp<TextStyle> }) {
  const parts = text.split(/(<b[^>]*>.*?<\/b>|<em>.*?<\/em>)/g).filter(Boolean);
  return <Text style={style}>{parts.map((p, i) => {
    const b = p.match(/^<b[^>]*>(.*)<\/b>$/), e = p.match(/^<em>(.*)<\/em>$/);
    if (b) return <Text key={i} style={[{ fontWeight: '800' }, boldStyle]}>{b[1]}</Text>;
    if (e) return <Text key={i} style={{ color: C.rust }}>{e[1]}</Text>;
    return p;
  })}</Text>;
}

export function Press({ onPress, disabled, style, children, label, role = 'button', selected }: {
  onPress?: () => void; disabled?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode; label?: string; role?: 'button' | 'link'; selected?: boolean;
}) {
  return <Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, selected }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [style as ViewStyle, pressed && !disabled && { transform: [{ scale: 0.97 }] }, disabled && { opacity: 0.45 }]}>{children}</Pressable>;
}

// A tapped play button keeps pulsing while its notes keep sounding (and 1.3s after the last one).
let activeKey: string | null = null;
export function usePlaying(key: string | undefined) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!key) return;
    const t = setInterval(() => setOn(activeKey === key && Date.now() - lastSound < 1300), 120);
    return () => clearInterval(t);
  }, [key]);
  return on;
}

// Chunky buttons: a solid face on a darker bottom edge that sinks in when pressed.
type BtnKind = 'primary' | 'secondary' | 'soft' | 'gold' | 'light' | 'ghost';
const KIND: Record<BtnKind, { bg: string; fg: string; edge: string; border?: string }> = {
  primary: { bg: C.rust, fg: C.white, edge: C.rustd },
  secondary: { bg: C.card, fg: C.ink, edge: EDGE, border: C.line },
  soft: { bg: C.card, fg: C.rust, edge: C.rust, border: C.rust },
  gold: { bg: C.mustard, fg: C.ink, edge: shade(C.mustard, 0.3) },
  light: { bg: C.card, fg: C.ink, edge: 'rgba(0,0,0,.28)' },
  ghost: { bg: 'rgba(255,255,255,.16)', fg: C.cream, edge: 'rgba(0,0,0,.22)' },
};
export function Btn({ title, onPress, kind = 'secondary', disabled, play, playKey, style, small, color, children }: {
  title?: string; onPress: () => void; kind?: BtnKind; disabled?: boolean; play?: boolean; playKey?: string; style?: StyleProp<ViewStyle>; small?: boolean; color?: string; children?: ReactNode;
}) {
  const key = play ? playKey ?? title : undefined, playing = usePlaying(key), k = KIND[kind], fg = color ?? k.fg, bw = k.border ? 2 : 0;
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={() => { if (key) activeKey = key; onPress(); }}
    style={({ pressed }) => [s.btn, small && s.btnSmall, { backgroundColor: k.bg, borderWidth: bw, borderColor: k.border, borderBottomColor: k.edge, borderBottomWidth: 5 }, pressed && !disabled && s.sunk, playing && s.playing, disabled && { opacity: 0.45 }, style]}>
    {play && <PlayIcon color={fg} />}
    {children ?? <Text style={[s.btnText, small && { fontSize: 17 }, { color: fg }]} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>}
  </Pressable>;
}

export const Card = ({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) => <View style={[s.card, style]}>{children}</View>;
export const SectLabel = ({ children, style, color }: { children: ReactNode; style?: StyleProp<ViewStyle>; color?: string }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 18, marginHorizontal: 2, marginBottom: 6 }, style]}>{typeof children === 'string' ? <Text style={[s.sect, color ? { color } : null]}>{children}</Text> : children}</View>;
export const SectText = ({ children }: { children: ReactNode }) => <Text style={s.sect}>{children}</Text>;
export const Draft = ({ left, color }: { left?: boolean; color?: string }) => <Text style={[s.draft, left && { textAlign: 'left' }, color ? { color } : null]}>Draft lesson content · pending musical review</Text>;
export const Display = ({ children, size = 30, style }: { children: ReactNode; size?: number; style?: StyleProp<TextStyle> }) =>
  <Text accessibilityRole="header" style={[{ fontFamily: DISPLAY, fontSize: size, lineHeight: size * 1.1, color: C.ink }, style]}>{children}</Text>;

export type CoachKind = 'todo' | 'try' | 'good' | 'none';
export function Coach({ kind, text, hint, onHint, stepKey }: { kind: CoachKind; text: string; hint?: boolean; onHint?: () => void; stepKey: string }) {
  const pop = useRef(new Animated.Value(1)).current, wasGood = useRef(kind === 'good');
  useEffect(() => {
    if (kind === 'good' && !wasGood.current) { pop.setValue(0.4); Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: true }).start(); }
    wasGood.current = kind === 'good';
  }, [kind, pop]);
  if (kind === 'none') return null;
  const good = kind === 'good';
  return <View accessibilityLiveRegion="polite" style={[s.coach, good && s.coachGood, { minHeight: 60 }]}>
    <Animated.View style={[s.badge, { backgroundColor: good ? C.forest : kind === 'try' ? C.mustard : C.navy, transform: [{ scale: pop }] }]}>
      {good ? <CheckIcon /> : <TapIcon color={kind === 'try' ? C.ink : C.white} />}
    </Animated.View>
    <Rich text={text} style={s.coachText} />
    {hint && <Press onPress={onHint} style={s.hintBtn}><Text style={{ fontWeight: '700', fontSize: 15.5, color: C.ink }}>Hint</Text></Press>}
  </View>;
}

export function Picky({ text, pop }: { text: string; pop?: number }) {
  const a = useRef(new Animated.Value(1)).current;
  useEffect(() => { if (!pop) return; a.setValue(0.6); Animated.spring(a, { toValue: 1, friction: 4, useNativeDriver: true }).start(); }, [pop, a]);
  return <View style={s.picky}>
    <Mascot pose="point" size={54} />
    <Animated.View style={[s.pickyBubble, { transform: [{ scale: a }] }]}><Rich text={text} style={{ fontSize: 18.5, fontWeight: '600', lineHeight: 25.5, color: C.ink }} /></Animated.View>
  </View>;
}

// ---------- Overlays: bottom sheet, celebration toast, small toast ----------
type Overlay = { sheet: ReactNode | null; cheer: { text: string; n: number } | null; toast: { text: string; n: number } | null };
let state: Overlay = { sheet: null, cheer: null, toast: null };
const subs = new Set<(o: Overlay) => void>();
const emit = (o: Partial<Overlay>) => { state = { ...state, ...o }; subs.forEach(f => f(state)); };
let n = 0;
export const sheet = (content: ReactNode) => emit({ sheet: content });
export const closeSheet = () => emit({ sheet: null });
export const sheetOpen = () => !!state.sheet;
export const cheer = (text: string) => { emit({ cheer: { text, n: ++n } }); AccessibilityInfo.announceForAccessibility(text); };
export const toast = (text: string) => emit({ toast: { text, n: ++n } });

export function OverlayHost({ bottom = 92 }: { bottom?: number }) {
  const [o, setO] = useState(state), insets = useSafeAreaInsets();
  useEffect(() => { subs.add(setO); return () => { subs.delete(setO); }; }, []);
  const slide = useRef(new Animated.Value(0)).current, [shown, setShown] = useState<ReactNode | null>(null);
  useEffect(() => {
    if (o.sheet) { setShown(o.sheet); Animated.timing(slide, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }
    else Animated.timing(slide, { toValue: 0, duration: 220, useNativeDriver: true }).start(({ finished }) => { if (finished) setShown(null); });
  }, [o.sheet, slide]);
  return <>
    <Flash item={o.cheer} style={[s.cheer, { bottom: bottom + insets.bottom }]} ms={2600}>{t => <><Mascot pose="thumbs-up" size={44} /><Text style={s.cheerText}>{t}</Text></>}</Flash>
    <Flash item={o.toast} style={[s.toast, { bottom: 110 + insets.bottom }]} ms={1800}>{t => <Text style={s.toastText}>{t}</Text>}</Flash>
    {shown && <>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(28,58,64,.35)', opacity: slide }]}><Pressable accessibilityLabel="Close" style={{ flex: 1 }} onPress={closeSheet} /></Animated.View>
      <Animated.View accessibilityViewIsModal style={[s.sheet, { paddingBottom: 24 + insets.bottom, transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [700, 0] }) }] }]}>
        <View style={s.grab} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 6 }}>{shown}</ScrollView>
      </Animated.View>
    </>}
  </>;
}
function Flash({ item, style, ms, children }: { item: { text: string; n: number } | null; style: StyleProp<ViewStyle>; ms: number; children: (t: string) => ReactNode }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!item) return;
    a.setValue(0);
    Animated.sequence([Animated.spring(a, { toValue: 1, friction: 6, useNativeDriver: true }), Animated.delay(ms), Animated.timing(a, { toValue: 0, duration: 250, useNativeDriver: true })]).start();
  }, [item?.n]);
  if (!item) return null;
  return <Animated.View pointerEvents="none" style={[style, { opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}>{children(item.text)}</Animated.View>;
}

export const SheetTitle = ({ children }: { children: ReactNode }) => <Text accessibilityRole="header" style={{ fontSize: 21.5, fontWeight: '800', color: C.ink, marginBottom: 8 }}>{children}</Text>;
export const SheetP = ({ text, style }: { text: string; style?: StyleProp<TextStyle> }) => <Rich text={text} style={[{ fontSize: 19, lineHeight: 27.5, color: C.ink, marginBottom: 12 }, style]} />;

export const s = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 56, borderRadius: 16, paddingHorizontal: 10, flex: 1 },
  btnSmall: { minHeight: 48 },
  sunk: { borderBottomWidth: 2, marginBottom: 3, transform: [{ translateY: 3 }] },
  playing: { borderColor: C.rust, borderWidth: 2, borderBottomColor: C.rustd },
  btnText: { fontWeight: '800', fontSize: 18.5, letterSpacing: 0.2 },
  card: { backgroundColor: C.card, borderRadius: 18, ...flat },
  sect: { fontSize: 13, fontWeight: '800', letterSpacing: 0.9, textTransform: 'uppercase', color: C.ink },
  draft: { marginTop: 16, fontSize: 14, color: C.ink2, textAlign: 'center' },
  coach: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, borderWidth: 2, borderColor: C.line, backgroundColor: C.card },
  coachGood: { backgroundColor: C.goodBg, borderColor: C.goodLine },
  coachText: { flex: 1, fontSize: 19.5, lineHeight: 26.5, fontWeight: '600', color: C.ink },
  badge: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  hintBtn: { height: 36, paddingHorizontal: 12, borderRadius: 10, borderWidth: 2, borderBottomWidth: 3, borderColor: C.line, borderBottomColor: EDGE, backgroundColor: C.cream, justifyContent: 'center' },
  picky: { flexDirection: 'row', gap: 10, alignItems: 'flex-end', marginTop: 2, marginBottom: 12 },
  pickyBubble: { flex: 1, marginBottom: 6, paddingVertical: 10, paddingHorizontal: 13, borderRadius: 16, backgroundColor: C.card, borderWidth: 2, borderColor: C.line },
  cheer: { position: 'absolute', left: 12, right: 12, zIndex: 31, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingLeft: 8, paddingRight: 16, borderRadius: 16, backgroundColor: C.forest },
  cheerText: { flex: 1, fontSize: 19, fontWeight: '800', lineHeight: 24, color: C.white },
  toast: { position: 'absolute', alignSelf: 'center', zIndex: 30, backgroundColor: C.ink, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12 },
  toastText: { color: C.cream, fontSize: 16, fontWeight: '600' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '82%', backgroundColor: C.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingTop: 10, paddingHorizontal: 20 },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: C.line, alignSelf: 'center', marginBottom: 14 },
});
