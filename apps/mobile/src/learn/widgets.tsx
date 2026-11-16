import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { C, DEGC } from './theme';
import { CapIcon, CheckIcon } from './icons';
import { Press, Rich } from './ui';
import { GSC, NAMES, PC, STEPS, sharp, type Quality } from './music';

// ---------- Scale strip: seven (or eight) cells, chord tones lit ----------
export type Cell = { name: string; num?: string; lit?: 0 | 1 | 2 | 3; mark?: string; sel?: boolean; onPress?: () => void };
const litBg = [C.rust, C.mustard, C.forest, C.navy], litFg = [C.white, C.ink, C.white, C.white];
export function ScaleStrip({ cells, size = 'normal', style }: { cells: Cell[]; size?: 'normal' | 'mini' | 'letters'; style?: object }) {
  return <View style={[w.strip, style]}>{cells.map((c, i) => {
    const on = c.lit != null, fg = on ? litFg[c.lit!] : c.onPress ? C.ink : C.grey;
    const body = <>
      <Text style={[w.scB, size === 'mini' && { fontSize: 17 }, size === 'letters' && { fontSize: 19.5 }, { color: fg }]}>{c.name}</Text>
      {c.num != null && <Text style={[w.scSmall, size === 'mini' && { fontSize: 11.5 }, { color: fg }]}>{c.num}</Text>}
      {!!c.mark && <Text style={w.scMark}>{c.mark}</Text>}
    </>;
    const style = [w.sc, size === 'mini' && { paddingVertical: 5 }, size === 'letters' && { paddingVertical: 11 }, on && { backgroundColor: litBg[c.lit!], borderColor: litBg[c.lit!] }, c.sel && { borderColor: C.ink, borderWidth: 2.5 }];
    return c.onPress ? <Press key={i} onPress={c.onPress} selected={c.sel} label={`${c.name}${c.num ? `, note ${c.num}` : ''}`} style={style}>{body}</Press> : <View key={i} style={style}>{body}</View>;
  })}</View>;
}
export const LearnedLabel = ({ text }: { text: string }) => <View style={w.learned}><CapIcon /><Text style={w.sect}>{text}</Text></View>;

// "Notes 1, 3 and 5: G B D", each note colored by its degree
export function NotesLine({ lead, names }: { lead: string; names: string[] }) {
  return <View style={w.notesline}><Text style={w.nlLead}>{lead}:</Text>{names.map((n, k) => <View key={k} style={[w.nl, { backgroundColor: litBg[k] }]}><Text style={[w.nlText, { color: litFg[k] }]}>{n}</Text></View>)}</View>;
}
export function NotesArrow({ from, to }: { from: string; to: string }) {
  return <View style={w.notesline}><Text style={w.nlLead}>Lower the 3 one fret:</Text><View style={[w.nl, { backgroundColor: C.mustard }]}><Text style={[w.nlText, { color: C.ink }]}>{from}</Text></View><Text style={w.nlLead}>→</Text><View style={[w.nl, { backgroundColor: C.mustard }]}><Text style={[w.nlText, { color: C.ink }]}>{to}</Text></View></View>;
}

// Counting line: every fret from a chord's first note to its last, with big/small gap brackets.
export function CountLine({ c, hs = false }: { c: { t: string[]; g1: number; g2: number }; hs?: boolean }) {
  const r = PC(c.t[0]), n = c.g1 + c.g2, cells = Array.from({ length: n + 1 }, (_, k) => NAMES[(r + k) % 12] as string);
  const role = (k: number) => (k === 0 ? 0 : k === c.g1 ? 1 : k === n ? 2 : -1), inG = (nm: string) => GSC.includes(nm);
  const tight = (k: number) => hs && inG(cells[k]) && ((k < n && inG(cells[k + 1])) || (k > 0 && inG(cells[k - 1])));
  const gap = (a: number, b: number) => { const big = b - a === 4, col = big ? C.forest : C.rust;
    return <View style={{ flex: b - a + 1, alignItems: 'center' }}>
      <View style={{ alignSelf: 'stretch', marginHorizontal: `${50 / (b - a + 1)}%`, height: 7, borderWidth: 2, borderTopWidth: 0, borderColor: col, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 }} />
      <Text style={{ fontSize: 13, fontWeight: '800', color: col, marginTop: 2 }}>{b - a} frets · {big ? 'big' : 'small'}</Text></View>; };
  return <View accessible accessibilityLabel={cells.map(sharp).join(', ')}>
    <View style={{ flexDirection: 'row', marginHorizontal: 2 }}>{cells.map((nm, k) => { const ro = role(k), out = ro < 0 && !inG(nm);
      return <View key={k} style={[w.cl, ro >= 0 && { backgroundColor: litBg[ro] }, tight(k) && { borderWidth: 2, borderColor: C.rust }]}>
        <Text style={[{ fontSize: 15.5, fontWeight: '800', color: C.ink }, ro >= 0 && { color: litFg[ro] }, out && { color: '#B9B09C', fontWeight: '600', fontSize: 14 }]}>{sharp(nm)}</Text></View>; })}</View>
    {/* Brackets share the middle cell, so their flex totals overlap by one. */}
    <View style={{ flexDirection: 'row', marginTop: 4, marginBottom: 6 }}>{gap(0, c.g1)}{gap(c.g1, n)}</View>
    <Text style={w.clcap}>Each note to the right is one fret higher. Faded notes aren't in G major.</Text>
  </View>;
}

// Scale recipe bar: notes on a track with W/H brackets, gaps to scale (whole = 2 units, half = 1).
export function RecipeBar({ fr, labels, cur, built, done, onNote }: { fr: number[]; labels: (i: number) => string; cur: number; built?: number; done?: boolean; onNote?: (i: number) => void }) {
  const [wd, setW] = useState(0), st = fr[0], inner = Math.max(0, wd - 28), pos = (i: number) => 14 + inner * (fr[i] - st) / 12;
  const p = built ?? 8;
  return <View style={w.recipe} onLayout={e => setW(e.nativeEvent.layout.width)} accessibilityLabel="Major scale recipe: whole, whole, half, whole, whole, whole, half">
    {wd > 0 && <>
      <View style={[w.rtrack, { width: inner }]} />
      <View style={[w.rtrack, { backgroundColor: C.forest, width: inner * (fr[Math.max(built != null ? p - 1 : cur, 0)] - st) / 12 }]} />
      {STEPS.map((x, i) => { const state = built != null ? (i < p - 1 ? 'done' : i === p - 1 && !done ? 'now' : 'todo') : (cur > 0 && i === cur - 1 ? 'now' : i < cur ? 'done' : '');
        return <View key={i} style={[w.rbr, { left: pos(i), width: pos(i + 1) - pos(i) }, state === 'done' && { borderColor: C.forest }, state === 'now' && { borderColor: C.ink }, state === 'todo' && { opacity: 0.45 }]}>
          <View style={[w.rbrTag, { backgroundColor: state === 'now' ? C.ink : x === 2 ? C.mustard : C.sky }]}><Text style={[w.rbrText, state === 'now' && { color: C.white }]}>{x === 2 ? 'W' : 'H'}</Text></View></View>; })}
      {fr.map((_, i) => { const known = built == null || i < p, isCur = i === cur, next = built != null && i === p && !done;
        const body = <Text style={[w.rnText, !known && { color: '#B0A895' }, next && { color: C.ink }]}>{labels(i)}</Text>;
        const style = [w.rn, { left: pos(i) - 12.5 }, i % 7 === 0 && { backgroundColor: C.rust }, !known && w.rnTodo, next && { borderWidth: 2, borderColor: C.ink, borderStyle: 'solid' as const }, isCur && { transform: [{ scale: 1.2 }], borderWidth: 2, borderColor: C.ink }];
        return onNote && known ? <Press key={i} onPress={() => onNote(i)} label={`Note ${labels(i)}`} style={style}>{body}</Press> : <View key={i} style={style}>{body}</View>; })}
    </>}
  </View>;
}

// Task carousel: one card per thing to find; the current one is centered and slides on when found.
export type Task = { title: string; sub: string; doneTitle: string; doneSub: string; label?: string };
export function TaskCards({ cards, p }: { cards: Task[]; p: number }) {
  const n = cards.length, cur = Math.min(p, n - 1), [wd, setW] = useState(0), x = useRef(new Animated.Value(cur)).current;
  useEffect(() => { Animated.timing(x, { toValue: cur, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [cur, x]);
  const cw = wd * 0.8;
  return <View style={{ marginHorizontal: -14, marginBottom: 10 }} accessibilityLiveRegion="polite" onLayout={e => setW(e.nativeEvent.layout.width)}>
    <View style={{ overflow: 'hidden' }}>
      <Animated.View style={{ flexDirection: 'row', gap: 10, transform: [{ translateX: Animated.add(Animated.multiply(x, -(cw + 10)), wd * 0.1) }] }}>
        {wd > 0 && cards.map((c, i) => { const d = i < p, now = i === p;
          return <View key={i} style={[w.tcard, { width: cw }, now && w.tnow, d && w.tdone]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>{d && <CheckIcon size={13} color={C.forest} />}<Text style={[w.tsmall, d && { color: C.forest }]}>{c.label || 'Note'} {i + 1} of {n}</Text></View>
            <Text numberOfLines={1} style={{ marginTop: 2 }}><Rich text={d ? c.doneTitle : c.title} style={{ fontSize: 19.5, fontWeight: '800', color: C.ink }} /><Text style={{ fontSize: 16, fontWeight: '600', color: C.ink2 }}> · {d ? c.doneSub : c.sub}</Text></Text>
          </View>; })}
      </Animated.View>
    </View>
    <View style={w.tdots}>{cards.map((_, i) => <View key={i} style={[w.tdot, i < p && { backgroundColor: C.forest }, i === p && { backgroundColor: C.navy, width: 18, borderRadius: 4 }]} />)}</View>
  </View>;
}

export function KnownBtn({ onPress }: { onPress: () => void }) {
  return <Press onPress={onPress} label="Apply what you've learned" style={w.known}><CapIcon size={18} /><Text style={{ fontWeight: '700', fontSize: 16.5, color: C.ink }}>Apply what you've learned</Text><Text style={{ marginLeft: 'auto', fontSize: 21.5, color: C.ink2 }}>›</Text></Press>;
}
export const Row = ({ children, style }: { children: ReactNode; style?: object }) => <View style={[{ flexDirection: 'row', gap: 8, marginTop: 10 }, style]}>{children}</View>;

// Segmented pills (neck area, tempo)
export function Seg({ label, items, on, onPick, style }: { label: string; items: [string, string][]; on: string; onPick: (k: string) => void; style?: object }) {
  return <View style={[w.seg, style]} accessibilityRole="radiogroup" accessibilityLabel={label}>
    <Text style={w.segL}>{label}</Text>
    {items.map(([k, n]) => <Press key={k} onPress={() => onPick(k)} selected={on === k} style={[w.segB, on === k && w.segOn]}><Text numberOfLines={1} adjustsFontSizeToFit style={{ fontWeight: '700', fontSize: 14.5, color: C.ink }}>{n}</Text></Press>)}
  </View>;
}
export function PosRow({ items, on, onPick }: { items: string[]; on: number; onPick: (k: number) => void }) {
  return <View style={w.posrow}><Text style={w.posL}>Frets</Text>{items.map((p, k) => <Press key={k} onPress={() => onPick(k)} selected={k === on} style={[w.pp, k === on && { backgroundColor: C.ink, borderColor: C.ink }]}><Text style={{ fontWeight: '700', fontSize: 15, color: k === on ? C.white : C.ink }}>{p}</Text></Press>)}</View>;
}
// Diatonic chord chips
export function DChip({ title, sub, q, pick, on, dim, onPress }: { title: string; sub?: string; q?: Quality | null; pick?: boolean; on?: boolean; dim?: boolean; onPress: () => void }) {
  const bg = q === 'maj' ? ['#E3EDE0', '#BFD3BA'] : q === 'min' ? ['#DCE6EC', '#B8CAD6'] : q === 'dim' ? ['#F3E3C3', '#E2C88F'] : [C.card, C.line];
  return <Press onPress={onPress} disabled={dim} selected={pick || on} style={[w.dchip, { backgroundColor: bg[0], borderColor: bg[1] }, pick && { borderColor: C.ink, borderWidth: 2.5 }, on && { borderColor: C.rust, borderWidth: 2.5 }]}>
    <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>{title}</Text>
    {!!sub && <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.ink2 }}>{sub}</Text>}
  </Press>;
}
export const DChips = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', gap: 5, marginBottom: 12 }}>{children}</View>;
export const degChipColors = (k: number) => ({ bg: DEGC[k], fg: k === 1 ? C.ink : C.white });

export const w = StyleSheet.create({
  strip: { flexDirection: 'row', gap: 5 },
  sc: { flex: 1, borderRadius: 12, paddingVertical: 8, alignItems: 'center', backgroundColor: C.card, borderWidth: 2, borderColor: C.line },
  scB: { fontSize: 18.5, fontWeight: '800' },
  scSmall: { fontSize: 12.5, fontWeight: '700' },
  scMark: { position: 'absolute', top: -9, right: -5, backgroundColor: C.ink, color: C.white, fontSize: 12.5, fontWeight: '800', borderRadius: 8, paddingHorizontal: 5, overflow: 'hidden' },
  learned: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 2, marginBottom: 6 },
  sect: { fontSize: 13, fontWeight: '800', letterSpacing: 0.9, textTransform: 'uppercase', color: C.ink, flexShrink: 1 },
  notesline: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginHorizontal: 2, marginBottom: 12 },
  nlLead: { fontSize: 16, fontWeight: '700', color: C.ink2 },
  nl: { minWidth: 30, height: 26, paddingHorizontal: 6, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  nlText: { fontWeight: '800', fontSize: 16 },
  cl: { flex: 1, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 8, marginHorizontal: 2 },
  clcap: { marginHorizontal: 2, marginBottom: 12, fontSize: 14, color: C.ink2 },
  recipe: { height: 66, marginTop: 12 },
  rtrack: { position: 'absolute', left: 14, top: 43, height: 3, borderRadius: 2, backgroundColor: '#D8CDB6' },
  rbr: { position: 'absolute', top: 12, height: 12, borderWidth: 2, borderBottomWidth: 0, borderColor: '#CFC5B0', borderTopLeftRadius: 5, borderTopRightRadius: 5, alignItems: 'center' },
  rbrTag: { position: 'absolute', top: -11, minWidth: 20, height: 18, paddingHorizontal: 4, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  rbrText: { fontSize: 12.5, fontWeight: '800', color: C.ink },
  rn: { position: 'absolute', top: 32, width: 25, height: 25, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: C.forest, borderWidth: 2, borderColor: C.cream },
  rnTodo: { backgroundColor: C.card, borderWidth: 2, borderColor: '#CFC5B0', borderStyle: 'dashed' },
  rnText: { fontWeight: '800', fontSize: 12, color: C.white },
  tcard: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 14, backgroundColor: C.card, borderWidth: 2, borderColor: C.line, opacity: 0.45 },
  tnow: { opacity: 1, borderWidth: 2, borderColor: C.navy },
  tdone: { opacity: 0.6, backgroundColor: '#E3EDE0', borderColor: '#BFD3BA' },
  tsmall: { fontSize: 12, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase', color: C.rustd },
  tdots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 6 },
  tdot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.line },
  known: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 8, paddingVertical: 8, paddingHorizontal: 2 },
  seg: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 10, padding: 3, borderRadius: 12, backgroundColor: C.line },
  segL: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase', color: C.ink2, paddingLeft: 5, paddingRight: 6 },
  segB: { flex: 1, height: 32, paddingHorizontal: 4, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: C.card },
  posrow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5, marginTop: -4, marginBottom: 12 },
  posL: { fontSize: 12.5, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase', color: C.ink2, marginRight: 2 },
  pp: { height: 32, paddingHorizontal: 10, borderRadius: 9, borderWidth: 2, borderColor: C.line, backgroundColor: C.card, justifyContent: 'center' },
  dchip: { flex: 1, minWidth: 0, height: 52, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
});
