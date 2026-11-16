import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { C, NUMC, chunky, onColor, shade, softOn } from './theme';
import { CheckIcon, FlagIcon } from './icons';
import { Board, Piano, type BoardHandle, type Mark } from './Board';
import { Btn, Card, Coach, Display, Draft, POSES, Press, Rich, SectLabel } from './ui';
import { Bar, Header, KeepClose, NameItCard, NavLabel, OnBanjo, Tile, type Nav } from './chrome';
import { CH, LESSONS, chapterIndex } from './chapters';
import { S, saveLearn } from './store';
import { NOTE_GAP, play, seqCancel, seqCurrent, seqNext, stopBacking, strumNotes, wait } from './audio';
import { NUMW, TUNING, cap, pitch, sharp, type Pos } from './music';
import { showInfo, showKnown } from './sheets';
import type { LState, Scr } from './steps';

export function LessonScreen({ id, nav }: { id: string; nav: Nav }) {
  const C_ = LESSONS[id], L = S[C_.state] as LState, n = C_.steps.length, ch = chapterIndex(C_.chapter), info = CH[ch];
  const color = info.bg, fg = onColor(color), soft = softOn(color), gold = color === C.mustard;
  const [, force] = useReducer((x: number) => x + 1, 0), [tapKey, setTapKey] = useState(0);
  const board = useRef<BoardHandle>(null), body = useRef<ScrollViewInstance>(null), alive = useRef(true), dir = useRef(0), contentH = useRef(0);
  const st = L.step >= 1 && L.step <= n ? C_.steps[L.step - 1] : null;

  // Reopening a finished chapter starts at its overview; finishing it in place shows the recap.
  const opened = useRef(false);
  if (!opened.current) { opened.current = true; if (L.step > n) { L.step = 0; L.p = 0; L.msg = null; } }
  // Restore a saved step: steps set themselves up on entry.
  if (st && L._ready !== L.step) { L._ready = L.step; L.p = 0; L.msg = null; L.hint = false; st.init?.(L); }
  useEffect(() => { alive.current = true; return () => { alive.current = false; seqCancel(); stopBacking(); }; }, []);

  const scr: Scr = {
    update: force,
    strum: (list: Pos[]) => { seqNext(); void strumNotes(list.map(([s, f]) => pitch(s, f).midi), 60); },
    async seq(list, ms = NOTE_GAP) {
      const t = seqNext();
      for (const [s, f] of list) {
        if (t !== seqCurrent() || !alive.current) return false;
        L.s = s; L.f = f; L.msg = null; void play('banjo', pitch(s, f).midi); setTapKey(k => k + 1); force(); board.current?.scrollToFret(f); await wait(ms);
      }
      return t === seqCurrent();
    },
    scrollToFret: (f, f2) => board.current?.scrollToFret(f, f2),
    x: v => st?.x?.(L, v, scr), info: showInfo, known: showKnown, alive: () => alive.current,
  };

  const goto = (step: number) => {
    seqCancel(); stopBacking();
    dir.current = step > L.step ? 1 : -1; L.step = step; L._ready = step; L.p = 0; L.msg = null; L.hint = false;
    const next = C_.steps[step - 1]; next?.init?.(L);
    saveLearn(); force();
    body.current?.scrollTo({ y: 0, animated: false });
  };
  // Each new step slides in and brings its fret into view.
  const slide = useRef(new Animated.Value(1)).current;
  useLayoutEffect(() => {
    if (dir.current) { slide.setValue(0); Animated.timing(slide, { toValue: 1, duration: 300, useNativeDriver: true }).start(); }
    // The board is shared across steps, so a step without its own starting fret goes back to the nut.
    const f = st?.scroll?.(L);
    setTimeout(() => (f != null ? board.current?.scrollToFret(f, true) : board.current?.scrollFretToLeft(0)), 60);
  }, [L.step]);

  const fret = (s: number, f: number) => {
    if (!st) return;
    // The board plays every tap. Outside lessons that use the 5th string, a tap there just explains, without counting.
    if (s === 5 && !C_.use5) { seqCancel(); L.msg = C_.on5 || null; force(); return; }
    seqCancel();
    const was = st.done(L);
    L.msg = st.tap(L, s, f); L.s = s; L.f = f;
    st.afterTap?.(L, scr);
    if (!was && st.done(L)) st.onDone?.(L, scr);
    setTapKey(k => k + 1); force();
    const nf = st.scroll?.(L); if (nf != null) board.current?.scrollToFret(nf);
  };
  const key = (m: number) => {
    if (!st) return;
    const s = L.s || st.pianoS || 1; L.s = s; L.f = m - TUNING[s].midi + TUNING[s].start; L.msg = null;
    void play('piano', m); setTapKey(k => k + 1); force(); board.current?.scrollToFret(L.f!);
  };
  const hint = () => { if (!st) return; L.hint = true; L.msg = null; force(); const f = st.hintFret?.(L) ?? st.prompts?.[L.p]?.f; if (f != null) board.current?.scrollToFret(f); };

  // When "Get out your banjo" first appears, bring it into view.
  const done = st ? st.done(L) : false, showBanjo = !!(st && done && st.banjo), prevBanjo = useRef(showBanjo);
  useEffect(() => {
    if (showBanjo && !prevBanjo.current && st && !st.quietBanjo) setTimeout(() => body.current?.scrollToEnd({ animated: true }), 250);
    prevBanjo.current = showBanjo;
  }, [showBanjo]);

  const header = <Header bg={color} onBack={() => (L.step > 0 ? goto(0) : nav.pop())} info="lesson" center={L.step === 0 ? <NavLabel>Chapter {ch + 1} of {CH.length}</NavLabel> : <>
    <Press onPress={() => goto(0)} label={`${info.title}: chapter overview`}><NavLabel sm>{info.title}</NavLabel></Press>
    <View style={l.segs}>{C_.steps.map((_, i) => <Press key={i} onPress={() => { if (L.step <= n) goto(i + 1); }} label={`Step ${i + 1}`} style={[l.seg, { backgroundColor: gold ? 'rgba(28,58,64,.22)' : 'rgba(255,255,255,.28)' }, (i + 1 < L.step || L.step > n) && { backgroundColor: fg }, i + 1 === L.step && { backgroundColor: gold ? C.cream : C.mustard }, { opacity: 1 }]}><View /></Press>)}</View>
  </>} />;

  let content, bar;
  if (L.step === 0) {
    content = <>
      <View style={[l.hero, { backgroundColor: color }]}>
        <Tile bg={shade(color, 0.18)} icon={info.icon} size={60} />
        <Display size={38} style={{ marginTop: 14, marginBottom: 8, color: fg }}>{info.title}</Display>
        <Rich text={C_.why} style={[l.why, { color: soft, marginHorizontal: 0 }]} boldStyle={{ color: fg }} />
        <View style={l.chips}>{[`${n} steps`, `About ${C_.minutes} min`].map(t => <View key={t} style={[l.chip, { backgroundColor: shade(color, 0.2) }]}><Text style={[l.chipText, { color: fg }]}>{t}</Text></View>)}</View>
      </View>
      <SectLabel>You'll be able to</SectLabel>
      <Card style={{ paddingHorizontal: 14, paddingVertical: 6 }}>{C_.outcomes.map((o, i) => <View key={i} style={[l.outcome, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}><View style={l.ok}><CheckIcon size={14} /></View><Text style={l.outcomeText}>{o}</Text></View>)}</Card>
      <KeepClose text="Keep your banjo close. Each step ends with something to try on it." />
      <SectLabel>{`${n} short steps · about ${C_.minutes} minutes`}</SectLabel>
      <View style={{ gap: 8 }}>{C_.steps.map((s, i) => <Press key={i} onPress={() => goto(i + 1)} style={[l.card, l.stepRow]}><View style={[l.num, { backgroundColor: NUMC[i % 4] }]}><Text style={l.numText}>{i + 1}</Text></View><Text style={{ flex: 1, fontSize: 18, color: C.ink }}>{s.t}</Text><Text style={l.chev}>›</Text></Press>)}</View>
      {C_.songs && <><SectLabel>{C_.songs.label}</SectLabel>{C_.songs.list.map(x => <Press key={x.info} onPress={() => showInfo(x.info)} style={[l.card, l.rowBtn]}><View style={{ flex: 1 }}><Text style={l.rowTitle}>{x.title}</Text><Text style={l.rowSub}>{x.sub}</Text></View><Text style={l.chev}>›</Text></Press>)}</>}
      {C_.explore && <><SectLabel>Free play</SectLabel><Press onPress={() => nav.push(C_.explore!)} style={[l.card, l.rowBtn]}><View style={{ flex: 1 }}><Text style={l.rowTitle}>Explore on your own</Text><Text style={l.rowSub}>{C_.exploreSub}</Text></View><Text style={l.chev}>›</Text></Press></>}
      {id === 'fundamentals' && <Press onPress={() => showInfo('frets')} style={[l.card, l.rowBtn]}><Text style={[l.rowTitle, { flex: 1 }]}>Why do frets get closer together?</Text><Text style={l.chev}>›</Text></Press>}
      <Draft />
    </>;
    bar = <Btn kind="primary" title="Start lesson" onPress={() => goto(1)} />;
  } else if (!st) {
    const next = CH[ch + 1];
    content = <>
      <View style={{ alignItems: 'center', paddingTop: 6 }}>
        <Text style={[l.steplbl, { color: soft }]}>Chapter {ch + 1} complete</Text>
        <Display size={44} style={{ color: fg, textAlign: 'center', marginTop: 2 }}>Nice pickin'!</Display>
        <Celebrate />
        <View style={l.chips}>{[[n, 'steps'], [C_.recap.length, 'ideas'], [C_.minutes, 'minutes']].map(([v, t]) => <View key={t} style={[l.stat, { backgroundColor: shade(color, 0.2) }]}><Text style={[l.statNum, { color: fg }]}>{v}</Text><Text style={[l.chipText, { color: soft }]}>{t}</Text></View>)}</View>
      </View>
      <SectLabel color={fg} style={{ marginTop: 24 }}>Chapter recap</SectLabel>
      <View style={{ gap: 10 }}>{C_.recap.map(([t, p], i) => <Card key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', padding: 14, borderColor: 'transparent' }}><View style={[l.num, { backgroundColor: NUMC[i % 4] }]}><Text style={l.numText}>{i + 1}</Text></View><View style={{ flex: 1 }}><Text style={{ fontSize: 18.5, fontWeight: '800', color: C.ink }}>{t}</Text><Text style={{ fontSize: 18, color: C.body, marginTop: 3, lineHeight: 24.5 }}>{p}</Text></View></Card>)}</View>
      <KeepClose text="Before moving on, play through each step once more on your banjo, without looking at the screen." />
      {C_.explore && <Press onPress={() => nav.push(C_.explore!)} style={[l.card, l.rowBtn, l.onColor]}><View style={{ flex: 1 }}><Text style={l.rowTitle}>Explore on your own</Text><Text style={l.rowSub}>{C_.exploreSub}</Text></View><Text style={l.chev}>›</Text></Press>}
      {next ? <><SectLabel color={fg}>Up next</SectLabel><Press onPress={() => nav.go(next.id)} style={[l.card, l.next, l.onColor]}><Tile bg={next.bg} icon={next.icon} /><View style={{ flex: 1 }}><Text style={{ fontSize: 18.5, fontWeight: '800', color: C.ink }}>{next.title}</Text><Text style={{ fontSize: 14.5, color: C.ink2, marginTop: 2, lineHeight: 19 }}>{C_.bridge}</Text></View><Text style={l.chev}>›</Text></Press></>
        : <View style={[l.goal, { marginTop: 14 }]}><View style={l.flag}><FlagIcon color={C.ink} /></View><View style={{ flex: 1 }}><Text style={{ fontSize: 14, color: C.sage, fontWeight: '700' }}>Where this leads</Text><Text style={{ fontSize: 18.5, fontWeight: '800', color: C.cream }}>Play any chord, anywhere on the neck</Text></View></View>}
      <Draft color={soft} />
    </>;
    bar = next ? <><Btn kind="ghost" color={fg} title="Learn" onPress={nav.home} style={{ flex: 0.38 }} /><Btn kind="light" color={gold ? C.ink : color} title="Next chapter" onPress={() => nav.go(next.id)} /></>
      : <Btn kind="light" color={gold ? C.ink : color} title="Back to Learn" onPress={nav.home} />;
  } else {
    const marks: Mark[] = st.marks(L).map(m => (!m.ghost && !m.target && m.s === L.s && m.f === L.f ? { ...m, ring: true } : m));
    if (L.f != null && L.s && !st.noSel && !marks.some(m => !m.target && m.s === L.s && m.f === L.f)) marks.push({ s: L.s, f: L.f, label: sharp(pitch(L.s, L.f).name), fill: C.rust, ring: true });
    let pianoEl = null;
    if (st.piano) {
      const s = L.s || st.pianoS || 4, f = L.s ? L.f ?? TUNING[s].start : TUNING[s].start, m = pitch(s, f).midi, o = TUNING[s].midi, pf = st.pianoFrom;
      const inPf = pf != null && (!L.s || (m >= pf && m <= pf + 12));
      pianoEl = <Piano openMidi={inPf ? pf! : o + (m - o > 12 ? 12 : 0)} sel={L.s ? m : null} onKey={key} />;
    }
    const base = st.coach(L), [kind, text] = L.msg ? (['try', L.msg] as const) : base;
    content = <>
      <Text style={l.steplbl}>Step {L.step} of {n}</Text>
      <Display style={{ marginHorizontal: 2, marginBottom: 6 }}>{st.head}</Display>
      <Rich text={st.why} style={l.why} />
      {st.top?.(L, scr)}
      <Coach kind={kind} text={text} hint={!!base[2] && !L.hint && !done} onHint={hint} stepKey={`${id}:${L.step}`} />
      <View style={{ marginTop: 10 }}><Board ref={board} marks={marks} hl={st.hl ? st.hl(L) : L.s} neckL={st.neckL} onTap={fret} tapKey={tapKey} /></View>
      {st.caption && <Rich text={st.caption(L)} style={l.caption} />}
      {pianoEl}
      {st.extra?.(L, scr)}
      {done && st.nameIt && <NameItCard nm={st.nameIt(L)} nav={nav} />}
      {showBanjo && <OnBanjo text={st.banjo!.text} />}
    </>;
    bar = <><Btn title="Back" onPress={() => goto(L.step - 1)} style={{ flex: 0.38 }} /><Btn kind={done ? 'primary' : 'soft'} title="Continue" onPress={() => goto(L.step + 1)} /></>;
  }
  const full = L.step > 0 && !st;
  return <View style={{ flex: 1, backgroundColor: full ? color : C.cream }}>
    {header}
    <ScrollView ref={body} style={{ flex: 1, backgroundColor: full ? color : C.cream }} contentContainerStyle={l.body} showsVerticalScrollIndicator={false} onContentSizeChange={(_, h) => { contentH.current = h; }}>
      <Animated.View style={{ opacity: slide, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [28 * dir.current, 0] }) }] }}>{content}</Animated.View>
    </ScrollView>
    <Bar bg={full ? color : undefined}>{bar}</Bar>
  </View>;
}

// The mascot hops for joy on the chapter-complete screen (still when Reduce Motion is on).
function Celebrate() {
  const hop = useRef(new Animated.Value(0)).current, pop = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    Animated.spring(pop, { toValue: 1, friction: 5, useNativeDriver: true }).start();
    void AccessibilityInfo.isReduceMotionEnabled().then(still => {
      if (still) return;
      loop = Animated.loop(Animated.sequence([Animated.timing(hop, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }), Animated.timing(hop, { toValue: 0, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: true }), Animated.delay(700)]));
      loop.start();
    });
    return () => loop?.stop();
  }, []);
  return <View style={{ alignItems: 'center', marginTop: 12 }}>
    <Animated.Image source={POSES.cheer} accessible={false} resizeMode="contain" style={{ width: 200, height: 200, transform: [{ scale: pop }, { translateY: hop.interpolate({ inputRange: [0, 1], outputRange: [0, -22] }) }, { rotate: hop.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '6deg'] }) }] }} />
    <View style={l.shadow} />
  </View>;
}

export const l = StyleSheet.create({
  body: { paddingTop: 4, paddingHorizontal: 14, paddingBottom: 18 },
  why: { marginHorizontal: 2, marginBottom: 12, fontSize: 19.5, lineHeight: 27, color: C.body },
  steplbl: { fontSize: 14, fontWeight: '800', letterSpacing: 0.9, textTransform: 'uppercase', color: C.rust, marginTop: 8, marginHorizontal: 2, marginBottom: 4 },
  segs: { flexDirection: 'row', gap: 4, width: '100%', maxWidth: 230 },
  seg: { flex: 1, height: 8, borderRadius: 4 },
  hero: { marginTop: -604, paddingTop: 610, marginHorizontal: -14, paddingHorizontal: 18, paddingBottom: 22, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 12 },
  chipText: { fontSize: 15, fontWeight: '800' },
  stat: { minWidth: 88, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12, borderRadius: 16 },
  statNum: { fontSize: 25, fontWeight: '900' },
  shadow: { width: 120, height: 14, borderRadius: 7, backgroundColor: 'rgba(0,0,0,.16)', marginTop: -10 },
  outcome: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9 },
  outcomeText: { flex: 1, fontSize: 17, fontWeight: '600', color: C.ink },
  ok: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.forest, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: C.card, borderRadius: 18, ...chunky },
  onColor: { borderColor: 'transparent', borderBottomColor: 'rgba(0,0,0,.25)' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  num: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  numText: { color: C.white, fontWeight: '800', fontSize: 17 },
  chev: { fontSize: 25, fontWeight: '700', color: C.ink },
  rowBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, paddingHorizontal: 16, marginTop: 12 },
  rowTitle: { fontWeight: '800', fontSize: 18, color: C.ink },
  rowSub: { fontSize: 15, color: C.ink2, marginTop: 2 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4, padding: 12 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: C.ink },
  flag: { width: 48, height: 48, borderRadius: 14, backgroundColor: C.mustard, alignItems: 'center', justifyContent: 'center' },
  caption: { marginTop: 6, marginHorizontal: 4, fontSize: 15.5, color: C.ink2, textAlign: 'center' },
});
