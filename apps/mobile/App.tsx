import { useEffect, useMemo, useState } from 'react';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ClerkProvider, useAuth, useUser } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { createProgressClient } from './src/backend';
import { useProgress } from './src/use-progress';
import { Launch } from './src/auth/Launch';
import { AuthFlow } from './src/auth/AuthFlow';
import { LearnApp } from './src/learn/LearnApp';
import { clearLearn, loadLearn } from './src/learn/store';
import { seqCancel, stopBacking } from './src/learn/audio';
import { C, DISPLAY } from './src/learn/theme';

void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ Caprasimo: require('./assets/fonts/Caprasimo-Regular.ttf') });
  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (!fontsLoaded && !fontError) return null;
  return <SafeAreaProvider>
    <StatusBar style="dark" />
    {publishableKey ? <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}><Root /></ClerkProvider>
      : <SafeAreaView style={s.safe}><Missing /></SafeAreaView>}
  </SafeAreaProvider>;
}

function Root() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const [launched, setLaunched] = useState(false), [learnFor, setLearnFor] = useState<string | null>(null);
  useEffect(() => { void SplashScreen.hideAsync().catch(() => {}); }, []);
  useEffect(() => {
    if (!isSignedIn || !userId) { setLearnFor(null); return; }
    let live = true; void loadLearn(userId).then(() => { if (live) setLearnFor(userId); });
    return () => { live = false; };
  }, [isSignedIn, userId]);
  const ready = isLoaded && (!isSignedIn || learnFor === userId);
  return <SafeAreaView style={s.safe} edges={['left', 'right']}>
    {launched && ready && (isSignedIn && userId ? <SignedIn key={userId} userId={userId} /> : <AuthFlow />)}
    {!launched && <Launch ready={ready} onDone={() => setLaunched(true)} />}
  </SafeAreaView>;
}

function SignedIn({ userId }: { userId: string }) {
  const { getToken, signOut, sessionId } = useAuth(), { user } = useUser();
  const client = useMemo(() => createProgressClient(getToken), [getToken]);
  const progress = useProgress(userId, client);
  const name = user?.fullName || user?.firstName || null, email = user?.primaryEmailAddress?.emailAddress ?? null;
  const initials = ((name || email || '?').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(p => p[0]!.toUpperCase()).join('')) || '?';
  return <LearnApp account={{
    userId, name, email, initials, getToken,
    signOut: async () => { seqCancel(); stopBacking(); await signOut({ sessionId: sessionId ?? undefined }); },
    pauseForDeletion: progress.pauseForDeletion,
    clearDeleted: async () => { await progress.clearDeleted(); await clearLearn(userId); },
    deleting: !!progress.snapshot.deleting, busy: progress.busy,
  }} />;
}

function Missing() {
  return <View style={{ padding: 24, gap: 16 }}>
    <Text accessibilityRole="header" style={{ fontFamily: DISPLAY, fontSize: 34, color: C.ink }}>A little setup first.</Text>
    <Text style={{ fontSize: 16, lineHeight: 24, color: C.body }}>Sign-in isn't configured in this build. Add the Clerk publishable key and rebuild.</Text>
  </View>;
}
const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: C.cream } });
