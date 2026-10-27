import { useEffect, useMemo, useRef, useState } from 'react';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PracticeGuide } from './src/PracticeGuide';
import { DesignPreview } from './src/DesignPreview';
import * as Crypto from 'expo-crypto';
import { Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ClerkProvider, useAuth, useSession, useUser } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { useHostedAuth } from '@clerk/expo/hosted-auth';
import { createProgressClient } from './src/backend';
import { lessons } from './src/lessons';
import { useProgress } from './src/use-progress';
import { DeleteAccount } from './src/DeleteAccount';
import { LessonPlayer } from './src/LessonPlayer';
import { SoundCredits } from './src/SoundCredits';
import { startWorkout } from './src/workout';
import { TEST_LESSON_ID } from './src/progress-store';
import type { CompletedSession } from './src/progress';

function Button({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, (disabled || pressed) && { opacity: 0.55 }]}><Text style={styles.buttonText}>{label}</Text></Pressable>;
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ Caprasimo: require('./assets/fonts/Caprasimo-Regular.ttf') });
  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (!fontsLoaded && !fontError) return <View style={styles.safe} />;
  if (__DEV__ && (process.env.EXPO_PUBLIC_DESIGN_PREVIEW === '1' || (Platform.OS === 'web' && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('design-preview')))) return <SafeAreaProvider><DesignPreview /></SafeAreaProvider>;
  return <SafeAreaProvider>
    {publishableKey ? <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}><AuthenticatedApp /></ClerkProvider> :
      <SafeAreaView style={styles.safe}><View style={styles.page}>
        <Text style={styles.brand}>BANJOBRAIN</Text>
        <Text accessibilityRole="header" style={styles.headline}>A little setup first.</Text>
        <Text style={styles.body}>Sign-in is unavailable. Configure the Clerk publishable key for this development build.</Text>
      </View></SafeAreaView>}
  </SafeAreaProvider>;
}

function AuthenticatedApp() {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  function revealFocusedInput() {
    const input = TextInput.State.currentlyFocusedInput();
    if (input && Keyboard.isVisible()) {
      // Leave room for the field's primary action, not just its text baseline.
      scroll.current?.scrollResponderScrollNativeHandleToKeyboard(input, 96, true);
    }
  }
  useEffect(() => {
    const listener = Keyboard.addListener('keyboardDidShow', revealFocusedInput);
    return () => listener.remove();
  }, []);
  const { isLoaded, isSignedIn, sessionId, userId, getToken, signOut } = useAuth({ treatPendingAsSignedOut: false });
  const { user } = useUser();
  const { session } = useSession();
  const { startHostedAuth } = useHostedAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function openSignIn() {
    setBusy(true); setMessage('');
    try {
      const { createdSessionId } = await startHostedAuth();
      if (!createdSessionId) setMessage('Sign-in was cancelled. You can try again when you’re ready.');
    } catch {
      setMessage('Could not complete sign-in. Check your connection and try again.');
    } finally { setBusy(false); }
  }
  // Remount private UI on account/session changes, clearing results and pending requests.
  return <SafeAreaView style={styles.safe}>
    <StatusBar style="dark" />
    <KeyboardAvoidingView style={styles.keyboardArea} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={insets.top}>
    <ScrollView ref={scroll} style={styles.keyboardArea} contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      onFocus={() => requestAnimationFrame(revealFocusedInput)}
      onLayout={() => requestAnimationFrame(revealFocusedInput)}>
      {!isSignedIn && <Text style={styles.brand}>BANJOBRAIN</Text>}
      {!isLoaded ? <Text style={styles.body}>Restoring your account…</Text> : !isSignedIn ? <>
        <Text style={styles.eyebrow}>A LITTLE PRACTICE. EVERY DAY.</Text>
        <Text accessibilityRole="header" style={styles.headline}>Know your{'\n'}banjo better.</Text>
        <Text style={styles.body}>Short fretboard workouts. Progress that stays with you.</Text>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Make yourself at home</Text>
          <Text style={styles.body}>Sign in to save your practice, switch devices, and pick up after a reinstall.</Text>
          <Button label={busy ? 'Opening sign-in…' : 'Sign in or create account'} onPress={openSignIn} disabled={busy} />
        </View>
      </> : session?.status !== 'active' ? <Text style={styles.body}>Finish account verification to continue.</Text> : <AccountContent key={sessionId ?? userId} userId={userId!} getToken={getToken} scrollTop={() => scroll.current?.scrollTo({ y: 0, animated: false })}
        email={user?.primaryEmailAddress?.emailAddress} busy={busy} onSignOut={async () => {
          setBusy(true); setMessage('');
          try { await signOut({ sessionId: sessionId ?? undefined }); }
          catch { setMessage('Could not sign out. Please try again.'); }
          finally { setBusy(false); }
        }} />}
      {!!message && <Text accessibilityLiveRegion="polite" style={styles.notice}>{message}</Text>}

    </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

function AccountContent({ userId, getToken, email, busy, onSignOut, scrollTop }: {
  userId: string; getToken: () => Promise<string | null>; email?: string; busy: boolean; onSignOut: () => void; scrollTop: () => void;
}) {
  const client = useMemo(() => createProgressClient(getToken), [getToken]);
  const [screen, setScreen] = useState<'today' | 'account' | 'workout'>('today');
  const progress = useProgress(userId, client);
  const [lessonError, setLessonError] = useState('');
  const activeWorkout = progress.snapshot.workout;
  const activeLesson = lessons.find(lesson => lesson.id === activeWorkout?.lessonId);
  const completedLessons = new Set(progress.snapshot.sessions.filter(session => lessons.some(lesson => lesson.id===session.lessonId && lesson.version===session.contentVersion)).map(session => session.lessonId));
  useEffect(() => {
    scrollTop();
    if (screen === 'workout' && !activeWorkout) setScreen('today');
  }, [screen, activeWorkout?.phase, activeWorkout?.questionIndex]);
  async function begin(lesson: typeof lessons[number]) {
    setLessonError('');
    try {
      await progress.saveWorkout(startWorkout(userId, lesson, Crypto.randomUUID()));
      setScreen('workout');
    } catch { setLessonError('Could not start the workout. Please retry after the current save finishes.'); }
  }
  const testCandidate = useRef<CompletedSession | null>(null);
  const testCount = progress.snapshot.sessions.filter(item => item.lessonId === TEST_LESSON_ID).length;
  const practiceCount = progress.snapshot.sessions.length - testCount;
  function saveTest() {
    if (!__DEV__) return;
    testCandidate.current ??= { id: Crypto.randomUUID(), userId, lessonId: TEST_LESSON_ID,
      contentVersion: 1, completedAt: new Date().toISOString(), correct: 1, total: 1 };
    void progress.sync(testCandidate.current);
  }

  return <>
    <View style={styles.nav}>{screen==='workout' ? <Pressable accessibilityRole="button" onPress={() => setScreen('today')} style={{minHeight:44,flexDirection:'row',alignItems:'center',gap:12}}><Ionicons name="arrow-back" size={23} color="#142F38" /><Image source={require('./assets/mascot-guide.png')} style={{width:38,height:42}} resizeMode="contain" accessible={false} /><Text style={styles.label}>Practice</Text></Pressable> : <><Button label="Today" onPress={() => setScreen('today')} /><Button label="Account" onPress={() => setScreen('account')} /></>}</View>
    {screen !== 'workout' && <Text accessibilityRole="header" style={styles.headline}>{screen === 'today' ? 'A little better,\nevery day.' : 'Your account.'}</Text>}
    {screen === 'today' ? <>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>TODAY’S PRACTICE</Text>
        <Text style={styles.cardTitle}>One shape. Three chords.</Text>
        <PracticeGuide text="A little practice. A little more understanding." />
        {activeWorkout && <Button label="Resume saved workout" onPress={() => setScreen('workout')} disabled={!progress.ready || !!progress.snapshot.deleting} />}
        {lessons.map((lesson,index) => {
          const available = index===0 || completedLessons.has(lessons[index-1].id);
          const done = completedLessons.has(lesson.id);
          return <View key={lesson.id} style={styles.lessonRow}>
            <Text style={styles.body}>{index+1}. {lesson.title}{done ? ' · Completed' : ''}</Text>
            <Button label={!available ? 'Locked — finish the previous round' : done ? 'Practice again' : 'Start workout'}
              onPress={() => { void begin(lesson); }} disabled={!available || !progress.ready || progress.busy || !!activeWorkout || !!progress.snapshot.deleting} />
          </View>;
        })}
        {!!lessonError && <Text accessibilityLiveRegion="polite" style={styles.notice}>{lessonError}</Text>}
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your progress</Text>
        <Text style={styles.body}>{progress.ready ? `${practiceCount} completed practice sessions on this device.` : 'Loading progress…'}</Text>
        <Text accessibilityLiveRegion="polite" style={styles.body}>{progress.status}</Text>
        {progress.snapshot.pending.length > 0 && <Text style={styles.body}>{progress.snapshot.pending.length} pending upload(s). Sign back into this account on this device to recover them.</Text>}
        <Button label={progress.busy ? 'Syncing…' : 'Refresh / retry sync'} onPress={() => { void progress.sync(); }} disabled={progress.busy} />
      </View>
      {__DEV__ && <View style={styles.card}>
        <Text style={styles.cardTitle}>Development sync check</Text>
        <Text style={styles.body}>This saves a test record, not a lesson. It does not count toward practice progress.</Text>
        <Text style={styles.body}>{testCount} test session(s) available on this device.</Text>
        <Button label={testCount ? 'Test session saved locally' : 'Save one test session'} onPress={saveTest} disabled={!progress.ready || progress.busy || testCount > 0 || progress.snapshot.deleting} />
        <Text style={styles.body}>After “Synced,” sign into the same account on another device and tap “Refresh / retry sync.” The test session should appear there.</Text>
      </View>}

    </> : screen === 'workout' ? (activeWorkout && activeLesson ? <View style={{ gap: 16 }}><LessonPlayer key={activeWorkout.sessionId} lesson={activeLesson} state={activeWorkout} userId={userId} busy={progress.busy || !!progress.snapshot.deleting} save={progress.saveWorkout} finish={progress.sync} /><Text accessibilityLiveRegion="polite" style={styles.footer}>{progress.status.startsWith('Could not') ? progress.status : ''}</Text></View> : <Text style={styles.body}>Your saved workout is unavailable in this version. Its data has been kept.</Text>) : <View style={styles.card}><Text style={styles.body}>{email ?? 'Signed in'}</Text><Text style={styles.body}>Your completed practice belongs to this account. Pending uploads stay on this device after sign-out and resume only when you sign back into this account.</Text><Button label={busy ? 'Signing out…' : 'Sign out'} onPress={onSignOut} disabled={busy} /><SoundCredits /><DeleteAccount userId={userId} getToken={getToken} pause={progress.pauseForDeletion} clear={progress.clearDeleted} signOut={onSignOut} pending={!!progress.snapshot.deleting} disabled={busy || progress.busy} /></View>}
  </>;
}

const styles = StyleSheet.create({
  keyboardArea: { flex: 1 },
  safe: { flex: 1, backgroundColor: '#F7F1E5' },
  page: { padding: 20, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center', flexGrow: 1 },
  brand: { color: '#183A3D', fontWeight: '700', fontSize: 16, letterSpacing: 3 },
  eyebrow: { color: '#395A44', fontWeight: '700', fontSize: 12, letterSpacing: 1.5 },
  headline: { color: '#142F38', fontFamily: 'Caprasimo', fontSize: 38, fontWeight: '400', lineHeight: 45 },
  body: { color: '#273D42', fontSize: 17, lineHeight: 25 },
  card: { paddingVertical: 18, gap: 16, borderTopColor: '#DAD2C2', borderTopWidth: 1 },
  lessonRow: { gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E4DCCB' },
  cardTitle: { color: '#183A3D', fontSize: 23, fontWeight: '600' },
  label: { color: '#273D42', fontSize: 15, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#7D8277', borderRadius: 8, padding: 14, color: '#142F38', backgroundColor: '#FFFCF5', fontSize: 17, minHeight: 48 },
  button: { backgroundColor: '#A83F22', borderRadius: 28, minHeight: 50, padding: 14, justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  notice: { color: '#7D321E', fontSize: 15, lineHeight: 23 },
  footer: { color: '#4E625A', fontSize: 14, marginTop: 'auto', paddingTop: 16 },
  nav: { flexDirection: 'row', gap: 12 },
});
