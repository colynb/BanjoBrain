import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, View } from 'react-native';
import { C } from './theme';
import { OverlayHost, closeSheet, sheetOpen } from './ui';
import type { Nav } from './chrome';
import { LESSONS } from './chapters';
import { S, saveLearn } from './store';
import { seqCancel, stopBacking, stopBreak } from './audio';
import { HomeScreen } from './HomeScreen';
import { LessonScreen } from './LessonScreen';
import { EXPLORE } from './ExploreScreens';
import { AccountScreen, type Account } from './AccountScreen';
import { BreakPlayer } from './BreakPlayer';
import { RecipesScreen } from './RecipesScreen';
import { ScalesScreen } from './ScalesScreen';

// A small stack navigator: Home at the bottom, a chapter, its Explore page, or Account on top.
export function LearnApp({ account }: { account: Account }) {
  const [stack, setStack] = useState<string[]>(['home']), dir = useRef(0), slide = useRef(new Animated.Value(1)).current;
  const set = (next: string[], d: number) => {
    seqCancel(); stopBacking(); stopBreak(); closeSheet();
    const top = next[next.length - 1]; if (LESSONS[top]) { S.last = top; saveLearn(); }
    dir.current = d; setStack(next);
  };
  const nav: Nav = {
    push: id => set([...stack, id], 1),
    pop: () => { if (stack.length > 1) set(stack.slice(0, -1), -1); },
    go: id => set(['home', id], 1),
    home: () => set(['home'], -1),
  };
  useLayoutEffect(() => {
    if (!dir.current) return;
    slide.setValue(0); Animated.timing(slide, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [stack]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (sheetOpen()) { closeSheet(); return true; }
      if (stack.length > 1) { nav.pop(); return true; }
      return false;
    });
    return () => sub.remove();
  }, [stack]);
  const top = stack[stack.length - 1], Explore = EXPLORE[top];
  const screen = top === 'home' ? <HomeScreen nav={nav} firstName={account.name?.split(' ')[0]} initials={account.initials} />
    : top === 'account' ? <AccountScreen nav={nav} account={account} />
      : top === 'recipes' ? <RecipesScreen nav={nav} />
      : top === 'scaletypes' ? <ScalesScreen nav={nav} />
      : top === 'break' && __DEV__ ? <BreakPlayer nav={nav} />
      : LESSONS[top] ? <LessonScreen key={top} id={top} nav={nav} />
        : Explore ? <Explore nav={nav} /> : null;
  return <View style={{ flex: 1, backgroundColor: C.cream }}>
    <Animated.View key={top + stack.length} style={{ flex: 1, opacity: slide.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }), transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [60 * dir.current, 0] }) }] }}>{screen}</Animated.View>
    <OverlayHost />
  </View>;
}
