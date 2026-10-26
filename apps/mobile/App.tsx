import { useEffect, useMemo, useRef, useState } from 'react';
import * as Crypto from 'expo-crypto';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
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
import { TEST_LESSON_ID } from './src/progress-store';
import type { CompletedSession } from './src/progress';

function Button({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, (disabled || pressed) && { opacity: 0.55 }]}><Text style={styles.buttonText}>{label}</Text></Pressable>;
}

export default function App() {
  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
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
      <Text style={styles.brand}>BANJOBRAIN</Text>
      {!isLoaded ? <Text style={styles.body}>Restoring your account…</Text> : !isSignedIn ? <>
        <Text style={styles.eyebrow}>A LITTLE PRACTICE. EVERY DAY.</Text>
        <Text accessibilityRole="header" style={styles.headline}>Know your{'\n'}banjo better.</Text>
        <Text style={styles.body}>Short fretboard workouts. Progress that stays with you.</Text>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Make yourself at home</Text>
          <Text style={styles.body}>Sign in to save your practice, switch devices, and pick up after a reinstall.</Text>
          <Button label={busy ? 'Opening sign-in…' : 'Sign in or create account'} onPress={openSignIn} disabled={busy} />
        </View>
      </> : session?.status !== 'active' ? <Text style={styles.body}>Finish account verification to continue.</Text> : <AccountContent key={sessionId ?? userId} userId={userId!} getToken={getToken}
        email={user?.primaryEmailAddress?.emailAddress} busy={busy} onSignOut={async () => {
          setBusy(true); setMessage('');
          try { await signOut({ sessionId: sessionId ?? undefined }); }
          catch { setMessage('Could not sign out. Please try again.'); }
          finally { setBusy(false); }
        }} />}
      {!!message && <Text accessibilityLiveRegion="polite" style={styles.notice}>{message}</Text>}
      <Text style={styles.footer}>Small drills. Real understanding.</Text>
    </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

function AccountContent({ userId, getToken, email, busy, onSignOut }: {
  userId: string; getToken: () => Promise<string | null>; email?: string; busy: boolean; onSignOut: () => void;
}) {
  const client = useMemo(() => createProgressClient(getToken), [getToken]);
  const [screen, setScreen] = useState<'today' | 'account'>('today');
  const progress = useProgress(userId, client);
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
    <View style={styles.nav}><Button label="Today" onPress={() => setScreen('today')} /><Button label="Account" onPress={() => setScreen('account')} /></View>
    <Text accessibilityRole="header" style={styles.headline}>{screen === 'today' ? 'A little better,\nevery day.' : 'Your account.'}</Text>
    {screen === 'today' ? <>
      <View style={styles.card}><Text style={styles.eyebrow}>TODAY’S PRACTICE</Text><Text style={styles.cardTitle}>Good practice starts with good lessons.</Text><Text style={styles.body}>{lessons.length === 0 ? 'The starter lessons are awaiting independent music review. Practice will open once the content is approved.' : 'Your lessons are ready.'}</Text></View>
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

    </> : <View style={styles.card}><Text style={styles.body}>{email ?? 'Signed in'}</Text><Text style={styles.body}>Your completed practice belongs to this account. Pending uploads stay on this device after sign-out and resume only when you sign back into this account.</Text><Button label={busy ? 'Signing out…' : 'Sign out'} onPress={onSignOut} disabled={busy} /><DeleteAccount userId={userId} getToken={getToken} pause={progress.pauseForDeletion} clear={progress.clearDeleted} signOut={onSignOut} pending={!!progress.snapshot.deleting} disabled={busy || progress.busy} /></View>}
  </>;
}

const styles = StyleSheet.create({
  keyboardArea: { flex: 1 },
  safe: { flex: 1, backgroundColor: '#F7F1E5' },
  page: { padding: 24, gap: 22, width: '100%', maxWidth: 560, alignSelf: 'center', flexGrow: 1 },
  brand: { color: '#183A3D', fontWeight: '700', fontSize: 16, letterSpacing: 3 },
  eyebrow: { color: '#395A44', fontWeight: '700', fontSize: 12, letterSpacing: 1.5 },
  headline: { color: '#142F38', fontSize: 46, fontWeight: '900', lineHeight: 51 },
  body: { color: '#273D42', fontSize: 17, lineHeight: 25 },
  card: { padding: 20, gap: 16, borderColor: '#CFC6B5', borderWidth: 1, borderRadius: 16 },
  cardTitle: { color: '#183A3D', fontSize: 23, fontWeight: '600' },
  label: { color: '#273D42', fontSize: 15, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#7D8277', borderRadius: 8, padding: 14, color: '#142F38', backgroundColor: '#FFFCF5', fontSize: 17, minHeight: 48 },
  button: { backgroundColor: '#A83F22', borderRadius: 10, minHeight: 48, padding: 14, justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  notice: { color: '#7D321E', fontSize: 15, lineHeight: 23 },
  footer: { color: '#4E625A', fontSize: 14, marginTop: 'auto', paddingTop: 16 },
  nav: { flexDirection: 'row', gap: 12 },
});
