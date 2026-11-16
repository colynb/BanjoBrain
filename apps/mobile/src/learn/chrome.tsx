import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { C, EDGE, onColor, softOn } from './theme';
import { BackIcon, BanjoIcon, CHAPTER_ICON, ForkIcon } from './icons';
import { Mascot, Press, Rich } from './ui';
import { showInfo, showTune } from './sheets';
import type { NameIt } from './steps';

export type Nav = { push(id: string): void; pop(): void; go(id: string): void; home(): void };

// The header runs up under the status bar. On a solid chapter color its text and icons switch to the matching light or dark ink.
const HeaderFg = createContext<{ fg: string; soft: string }>({ fg: C.ink, soft: C.ink2 });
export const Status = ({ bg }: { bg?: string }) => <StatusBar style={bg && onColor(bg) !== C.ink ? 'light' : 'dark'} />;
export function Header({ onBack, center, info, bg }: { onBack: () => void; center: ReactNode; info?: string; bg?: string }) {
  const insets = useSafeAreaInsets(), fg = bg ? onColor(bg) : C.ink, soft = bg ? softOn(bg) : C.ink2;
  return <HeaderFg.Provider value={{ fg, soft }}><View style={[c.nav, { paddingTop: 6 + insets.top, backgroundColor: bg ?? C.cream }]}>
    <Status bg={bg} />
    <Press onPress={onBack} label="Back" style={[c.back, bg ? { backgroundColor: 'rgba(255,255,255,.16)', borderRadius: 14 } : null]}><BackIcon color={fg} /></Press>
    <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>{center}</View>
    {info ? <Press onPress={() => showInfo(info)} label="About this page" style={[c.icon, bg ? { backgroundColor: 'rgba(255,255,255,.16)', borderColor: 'rgba(255,255,255,.28)', borderBottomColor: 'rgba(0,0,0,.18)' } : null]}><Text style={{ fontWeight: '800', fontSize: 17, color: fg }}>?</Text></Press> : <View style={{ width: 44 }} />}
  </View></HeaderFg.Provider>;
}
export const NavLabel = ({ children, sm }: { children: ReactNode; sm?: boolean }) => { const t = useContext(HeaderFg); return <Text style={[c.navLabel, { color: t.fg }, sm && { fontSize: 14.5, color: t.soft }]} numberOfLines={1}>{children}</Text>; };
export const useHeaderFg = () => useContext(HeaderFg);

export function Bar({ children, bg }: { children: ReactNode; bg?: string }) {
  const insets = useSafeAreaInsets();
  return <View style={[c.bar, { paddingBottom: 14 + insets.bottom }, bg ? { backgroundColor: bg, borderTopWidth: 0 } : null]}>{children}</View>;
}

export const Tile = ({ bg, icon, size = 48 }: { bg: string; icon: string; size?: number }) => { const I = CHAPTER_ICON[icon as keyof typeof CHAPTER_ICON]; return <View style={[c.tile, { backgroundColor: bg, width: size, height: size }]}>{I && <I />}</View>; };

export const KeepClose = ({ text }: { text: string }) => <View style={c.keep}><View style={c.bicon}><BanjoIcon /></View><Text style={c.keepText}>{text}</Text></View>;

export function OnBanjo({ text }: { text: string }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, { toValue: 1, duration: 350, useNativeDriver: true }).start(); }, [a]);
  return <Animated.View style={[c.onbanjo, { opacity: a, transform: [{ translateX: a.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }] }]}>
    <View style={c.bicon}><BanjoIcon /></View>
    <View style={{ flex: 1 }}>
      <Text style={c.obH}>Get out your banjo!</Text>
      <Text style={c.obP}>{text}</Text>
      <Press onPress={showTune} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6, paddingVertical: 4 }}><ForkIcon size={15} color={C.mustard} /><Text style={{ color: C.mustard, fontSize: 15.5, fontWeight: '700' }}>Make sure you are tuned in open G ›</Text></Press>
    </View>
  </Animated.View>;
}

export function NameItCard({ nm, nav }: { nm: NameIt; nav?: Nav }) {
  if (!nm) return null;
  const nh = typeof nm === 'object' ? nm : { body: nm };
  if (typeof nm === 'object' && nm.info) return <View style={c.infocard}>
    <View style={c.ii}><Text style={{ color: C.white, fontStyle: 'italic', fontWeight: '800', fontSize: 18.5, fontFamily: 'Georgia' }}>i</Text></View>
    <View style={{ flex: 1 }}>
      <Rich text={nh.body} style={{ fontSize: 18.5, lineHeight: 26, color: C.ink }} />
      {!!nm.go && nav && <Press onPress={() => nav.push(nm.go!)} role="link" style={{ marginTop: 8 }}><Text style={c.more}>{nm.goLabel} ›</Text></Press>}
      {!!nm.more && <Press onPress={() => showInfo(nm.more!)} role="link" style={{ marginTop: 8 }}><Text style={c.more}>{nm.moreLabel || 'More on chord shapes'} ›</Text></Press>}
    </View>
  </View>;
  return <View style={c.nameit}>
    <Mascot pose="idea" size={52} />
    <View style={{ flex: 1 }}>
      {'head' in nh && nh.head ? <Text style={{ fontSize: 19.5, fontWeight: '800', color: C.rustd, marginBottom: 4 }}>{nh.head}</Text> : <Text style={c.niSmall}>There's a word for that</Text>}
      <Rich text={nh.body} style={{ fontSize: 18.5, lineHeight: 26, color: C.ink }} />
    </View>
  </View>;
}

export const c = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingBottom: 10 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.card, borderWidth: 2, borderBottomWidth: 4, borderColor: C.line, borderBottomColor: EDGE, alignItems: 'center', justifyContent: 'center' },
  navLabel: { fontSize: 16, fontWeight: '800', color: C.ink, textAlign: 'center' },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingTop: 12, paddingHorizontal: 16, borderTopWidth: 2, borderTopColor: C.line, backgroundColor: C.cream },
  tile: { borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  keep: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: C.sky },
  keepText: { flex: 1, fontSize: 16, lineHeight: 22.5, fontWeight: '600', color: C.ink },
  bicon: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.mustard, alignItems: 'center', justifyContent: 'center' },
  onbanjo: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: C.ink },
  obH: { fontSize: 18.5, fontWeight: '800', color: C.mustard },
  obP: { marginTop: 3, fontSize: 18.5, lineHeight: 26, color: C.cream },
  infocard: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 10, paddingVertical: 13, paddingHorizontal: 15, borderRadius: 18, backgroundColor: C.card, borderWidth: 2, borderColor: C.line },
  ii: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' },
  more: { color: C.rust, fontWeight: '800', fontSize: 16 },
  nameit: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginTop: 10, paddingVertical: 12, paddingRight: 14, paddingLeft: 8, borderRadius: 18, backgroundColor: '#F3E3BF', borderWidth: 2, borderColor: '#E6CC92' },
  niSmall: { fontSize: 14, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase', color: C.rustd, marginBottom: 3 },
});
