// Native sign in / sign up with Clerk (Core 3 custom flows), plus Sign in with Apple and Google.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, BackHandler, Easing, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import * as WebBrowser from 'expo-web-browser';
import { useSignIn, useSignUp, useSSO } from '@clerk/expo';
import { C, DISPLAY, EDGE } from '../learn/theme';
import { BackIcon } from '../learn/icons';
import { Btn, Display, POSES, Press } from '../learn/ui';
import { Status } from '../learn/chrome';

WebBrowser.maybeCompleteAuthSession();
// Sign in with Apple needs a paid Apple Developer team. To turn it back on: install expo-apple-authentication,
// set ios.usesAppleSignIn and the Clerk plugin's appleSignIn in app.json, and use useSignInWithApple from '@clerk/expo/apple' on iPhone.
const APPLE_SIGN_IN = false;
type Mode = 'welcome' | 'signup' | 'verify' | 'signin' | 'trust' | 'forgot' | 'reset';
const errText = (e: any, fb: string): string => e?.errors?.[0]?.longMessage || e?.errors?.[0]?.message || e?.longMessage || e?.message || fb;
const cancelled = (e: any) => e?.code === 'ERR_REQUEST_CANCELED' || e?.code === 'ERR_CANCELED';

export function AuthFlow() {
  const [mode, setMode] = useState<Mode>('welcome'), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [name, setName] = useState('');
  const [code, setCode] = useState(''), [busy, setBusy] = useState<string | null>(null), [err, setErr] = useState(''), [note, setNote] = useState('');
  const { signIn } = useSignIn(), { signUp } = useSignUp(), { startSSOFlow } = useSSO();
  const go = (m: Mode) => { setErr(''); setNote(''); setCode(''); setMode(m); };
  const back: Partial<Record<Mode, Mode>> = { signup: 'welcome', signin: 'welcome', verify: 'signup', trust: 'signin', forgot: 'signin', reset: 'forgot' };
  useEffect(() => { const sub = BackHandler.addEventListener('hardwareBackPress', () => { const b = back[mode]; if (!b) return false; go(b); return true; }); return () => sub.remove(); }, [mode]);
  const run = async (key: string, fn: () => Promise<void>) => { if (busy) return; setBusy(key); setErr(''); try { await fn(); } catch (e) { if (!cancelled(e)) setErr(errText(e, 'Something went wrong. Check your connection and try again.')); } finally { setBusy(null); } };
  const validEmail = /^\S+@\S+\.\S+$/.test(email.trim());

  // ---- Sign up: email + password, then a code sent by email ----
  const createAccount = () => run('signup', async () => {
    const { error } = await signUp.password({ emailAddress: email.trim(), password, ...(name.trim() ? { firstName: name.trim() } : {}) });
    if (error) return setErr(errText(error, 'Could not create your account.'));
    const sent = await signUp.verifications.sendEmailCode();
    if (sent.error) return setErr(errText(sent.error, 'Could not send the code. Try again.'));
    go('verify');
  });
  const verifySignUp = () => run('verify', async () => {
    const { error } = await signUp.verifications.verifyEmailCode({ code: code.trim() });
    if (error) return setErr(errText(error, 'That code didn\'t work. Check it and try again.'));
    if (signUp.status !== 'complete') return setErr('Your account needs one more detail before it can open. Please contact support.');
    const fin = await signUp.finalize(); if (fin.error) setErr(errText(fin.error, 'Could not open your account. Try signing in.'));
  });

  // ---- Sign in: email + password; a new device may need an emailed code ----
  const doSignIn = () => run('signin', async () => {
    const { error } = await signIn.password({ identifier: email.trim(), password });
    if (error) return setErr(errText(error, 'Could not sign in. Check your email and password.'));
    if (signIn.status === 'complete') { const fin = await signIn.finalize(); if (fin.error) setErr(errText(fin.error, 'Could not finish signing in.')); return; }
    if ((signIn.status === 'needs_client_trust' || signIn.status === 'needs_second_factor') && signIn.supportedSecondFactors?.some(f => f.strategy === 'email_code')) {
      const sent = await signIn.mfa.sendEmailCode(); if (sent.error) return setErr(errText(sent.error, 'Could not send the code.'));
      return go('trust');
    }
    setErr('This account needs a sign-in step BanjoBrain doesn\'t support yet.');
  });
  const verifyTrust = () => run('trust', async () => {
    const { error } = await signIn.mfa.verifyEmailCode({ code: code.trim() });
    if (error) return setErr(errText(error, 'That code didn\'t work. Check it and try again.'));
    if (signIn.status === 'complete') { const fin = await signIn.finalize(); if (fin.error) setErr(errText(fin.error, 'Could not finish signing in.')); }
    else setErr('Could not finish signing in. Please try again.');
  });

  // ---- Forgot password: emailed code, then a new password ----
  const sendReset = () => run('forgot', async () => {
    const c = await signIn.create({ identifier: email.trim() }); if (c.error) return setErr(errText(c.error, 'We couldn\'t find an account with that email.'));
    const s = await signIn.resetPasswordEmailCode.sendCode(); if (s.error) return setErr(errText(s.error, 'Could not send the reset code.'));
    setPassword(''); go('reset'); setNote(`We sent a code to ${email.trim()}.`);
  });
  const doReset = () => run('reset', async () => {
    const v = await signIn.resetPasswordEmailCode.verifyCode({ code: code.trim() }); if (v.error) return setErr(errText(v.error, 'That code didn\'t work.'));
    const p = await signIn.resetPasswordEmailCode.submitPassword({ password }); if (p.error) return setErr(errText(p.error, 'Could not set that password.'));
    if (signIn.status === 'complete') { const fin = await signIn.finalize(); if (fin.error) setErr(errText(fin.error, 'Password changed. Please sign in.')); }
    else { go('signin'); setNote('Password changed. Sign in with your new password.'); }
  });
  const resend = (which: 'verify' | 'trust' | 'reset') => run('resend', async () => {
    const r = which === 'verify' ? await signUp.verifications.sendEmailCode() : which === 'trust' ? await signIn.mfa.sendEmailCode() : await signIn.resetPasswordEmailCode.sendCode();
    if (r.error) return setErr(errText(r.error, 'Could not send a new code.'));
    setNote('A new code is on its way.');
  });

  // ---- Apple (off until the paid Apple team is set up) and Google ----
  const apple = () => run('apple', async () => {
    const r = await startSSOFlow({ strategy: 'oauth_apple' }); if (r.createdSessionId && r.setActive) await r.setActive({ session: r.createdSessionId });
  });
  const google = () => run('google', async () => { const r = await startSSOFlow({ strategy: 'oauth_google' }); if (r.createdSessionId && r.setActive) await r.setActive({ session: r.createdSessionId }); });

  if (mode === 'welcome') return <Welcome onStart={() => go('signup')} onSignIn={() => go('signin')} />;
  const social = <>
    {APPLE_SIGN_IN && <SocialButton kind="apple" busy={busy === 'apple'} onPress={apple} />}
    <SocialButton kind="google" busy={busy === 'google'} onPress={google} />
    <View style={a.or}><View style={a.orLine} /><Text style={a.orText}>or with email</Text><View style={a.orLine} /></View>
  </>;
  const codeField = <Field label="6-digit code" value={code} onChangeText={t => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" autoFocus />;
  const page = (title: string, sub: string, body: ReactNode) => <Page onBack={() => { const b = back[mode]; if (b) go(b); }} title={title} sub={sub} err={err} note={note}>{body}</Page>;
  if (mode === 'signup') return page('Create your account', 'Your place in every chapter is saved to your account.', <>
    {social}
    <Field label="First name (optional)" value={name} onChangeText={setName} autoCapitalize="words" textContentType="givenName" autoComplete="given-name" />
    <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" textContentType="emailAddress" autoComplete="email" />
    <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry textContentType="newPassword" autoComplete="new-password" hint="At least 8 characters." />
    <Btn kind="primary" title="Create account" disabled={!validEmail || password.length < 8 || !!busy} onPress={createAccount} style={a.cta}>{busy === 'signup' ? <ActivityIndicator color={C.white} /> : undefined}</Btn>
    <Press role="link" onPress={() => go('signin')} style={a.link}><Text style={a.linkText}>I already have an account</Text></Press>
  </>);
  if (mode === 'verify' || mode === 'trust') return page('Check your email', `Enter the code we sent to ${email.trim()}.${mode === 'trust' ? ' This confirms it\'s you on a new device.' : ''}`, <>
    {codeField}
    <Btn kind="primary" title="Continue" disabled={code.length < 6 || !!busy} onPress={mode === 'verify' ? verifySignUp : verifyTrust} style={a.cta}>{busy === mode ? <ActivityIndicator color={C.white} /> : undefined}</Btn>
    <Press role="link" disabled={!!busy} onPress={() => resend(mode)} style={a.link}><Text style={a.linkText}>Send a new code</Text></Press>
  </>);
  if (mode === 'signin') return page('Welcome back', 'Sign in to pick up where you left off.', <>
    {social}
    <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" textContentType="username" autoComplete="email" />
    <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry textContentType="password" autoComplete="current-password" />
    <Btn kind="primary" title="Sign in" disabled={!validEmail || !password || !!busy} onPress={doSignIn} style={a.cta}>{busy === 'signin' ? <ActivityIndicator color={C.white} /> : undefined}</Btn>
    <Press role="link" onPress={() => go('forgot')} style={a.link}><Text style={a.linkText}>Forgot your password?</Text></Press>
    <Press role="link" onPress={() => go('signup')} style={[a.link, { marginTop: 0 }]}><Text style={a.linkText}>Create an account</Text></Press>
  </>);
  if (mode === 'forgot') return page('Reset your password', 'We\'ll email you a code to set a new one.', <>
    <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" textContentType="emailAddress" autoComplete="email" autoFocus />
    <Btn kind="primary" title="Send code" disabled={!validEmail || !!busy} onPress={sendReset} style={a.cta}>{busy === 'forgot' ? <ActivityIndicator color={C.white} /> : undefined}</Btn>
  </>);
  return page('Choose a new password', 'Enter the code from your email and a new password.', <>
    {codeField}
    <Field label="New password" value={password} onChangeText={setPassword} secureTextEntry textContentType="newPassword" autoComplete="new-password" hint="At least 8 characters." />
    <Btn kind="primary" title="Save password" disabled={code.length < 6 || password.length < 8 || !!busy} onPress={doReset} style={a.cta}>{busy === 'reset' ? <ActivityIndicator color={C.white} /> : undefined}</Btn>
    <Press role="link" disabled={!!busy} onPress={() => resend('reset')} style={a.link}><Text style={a.linkText}>Send a new code</Text></Press>
  </>);
}

function Welcome({ onStart, onSignIn }: { onStart: () => void; onSignIn: () => void }) {
  const insets = useSafeAreaInsets(), bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.timing(bob, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }), Animated.timing(bob, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true })]));
    a.start(); return () => a.stop();
  }, [bob]);
  return <View style={[a.welcome, { paddingTop: 30 + insets.top, paddingBottom: 18 + insets.bottom }]}>
    <Status bg={C.forest} />
    <Text accessibilityRole="header" style={a.word}>BanjoBrain</Text>
    <Text style={a.promise}>Real, practical music theory for bluegrass banjo.</Text>
    <View style={{ flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center', minHeight: 240 }}>
      <View style={a.bubble}><Text style={{ fontSize: 17, lineHeight: 23, fontWeight: '600', color: C.ink }}>Hey there! Let's make banjo way more fun!</Text></View>
      <View style={a.tail} />
      <Animated.Image source={POSES.wave} accessible={false} resizeMode="contain" style={{ width: 230, height: 230, transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }, { rotate: bob.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-3deg'] }) }] }} />
      <View style={a.ground} />
    </View>
    <View style={{ width: '100%', gap: 8, marginTop: 14 }}>
      <Btn kind="gold" title="Get started" onPress={onStart} style={{ flex: 0 }} />
      <Btn kind="ghost" title="I already have an account" onPress={onSignIn} style={{ flex: 0 }} />
    </View>
  </View>;
}

// Sign-in pages: a solid forest band with the page's one headline, then the form on cream.
function Page({ onBack, title, sub, err, note, children }: { onBack: () => void; title: string; sub: string; err: string; note: string; children: ReactNode }) {
  const insets = useSafeAreaInsets(), sc = useRef<ScrollViewInstance>(null);
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <Status bg={C.forest} />
    <ScrollView ref={sc} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}>
      <View style={[a.band, { paddingTop: 600 + 6 + insets.top }]}>
        <Press onPress={onBack} label="Back" style={a.bandBack}><BackIcon color={C.cream} /></Press>
        <Display size={34} style={{ marginTop: 10, color: C.cream }}>{title}</Display>
        <Text style={a.sub}>{sub}</Text>
      </View>
      <View style={{ paddingHorizontal: 20 }}>
        {!!note && <Text accessibilityLiveRegion="polite" style={a.note}>{note}</Text>}
        {!!err && <Text accessibilityLiveRegion="assertive" style={a.err}>{err}</Text>}
        {children}
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}
function Field({ label, hint, ...p }: TextInputProps & { label: string; hint?: string }) {
  const [focus, setFocus] = useState(false);
  return <View style={{ marginTop: 14 }}>
    <Text style={a.label}>{label}</Text>
    <TextInput {...p} accessibilityLabel={label} autoCorrect={false} placeholderTextColor={C.ink2} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={[a.input, focus && { borderColor: C.navy }]} />
    {!!hint && <Text style={{ fontSize: 14.5, color: C.ink2, marginTop: 4 }}>{hint}</Text>}
  </View>;
}
function SocialButton({ kind, busy, onPress }: { kind: 'apple' | 'google'; busy: boolean; onPress: () => void }) {
  const apple = kind === 'apple';
  return <Press onPress={onPress} disabled={busy} label={`Continue with ${apple ? 'Apple' : 'Google'}`} style={[a.social, apple ? { backgroundColor: '#000', borderColor: '#000' } : null]}>
    {busy ? <ActivityIndicator color={apple ? C.white : C.ink} /> : <>
      {apple ? <Svg width={18} height={22} viewBox="0 0 17 20"><Path fill="#fff" d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8s2.3-1.3 3.1-2.5c1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM11.6 3c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5z" /></Svg>
        : <Svg width={20} height={20} viewBox="0 0 48 48"><Path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><Path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><Path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><Path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></Svg>}
      <Text style={{ fontSize: 19, fontWeight: '700', color: apple ? C.white : C.ink }}>Continue with {apple ? 'Apple' : 'Google'}</Text>
    </>}
  </Press>;
}

const a = StyleSheet.create({
  welcome: { flex: 1, alignItems: 'center', paddingHorizontal: 20, backgroundColor: C.forest },
  word: { fontFamily: DISPLAY, fontSize: 56.5, lineHeight: 63, color: C.cream, textAlign: 'center', marginBottom: 8 },
  promise: { fontSize: 19.5, lineHeight: 27, fontWeight: '600', textAlign: 'center', color: C.sage, maxWidth: 300 },
  bubble: { maxWidth: 260, backgroundColor: C.card, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 16 },
  tail: { width: 18, height: 18, backgroundColor: C.card, transform: [{ rotate: '45deg' }], marginTop: -12, marginBottom: -6 },
  ground: { width: 220, height: 18, borderRadius: 9, backgroundColor: 'rgba(0,0,0,.16)', marginTop: -16 },
  band: { backgroundColor: C.forest, marginTop: -600, paddingHorizontal: 20, paddingBottom: 26, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, marginBottom: 10 },
  bandBack: { width: 44, height: 44, marginLeft: -6, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.16)', alignItems: 'center', justifyContent: 'center' },
  sub: { fontSize: 18.5, lineHeight: 25.5, color: C.sage, marginTop: 8 },
  note: { marginTop: 10, padding: 12, borderRadius: 12, backgroundColor: C.goodBg, color: C.forest, fontSize: 16.5, fontWeight: '600' },
  err: { marginTop: 10, padding: 12, borderRadius: 12, backgroundColor: '#F6DED5', color: C.rustd, fontSize: 16.5, fontWeight: '600' },
  label: { fontSize: 15, fontWeight: '700', color: C.ink, marginBottom: 6 },
  input: { minHeight: 54, borderRadius: 16, borderWidth: 2, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, fontSize: 18.5, color: C.ink },
  cta: { flex: 0, marginTop: 20 },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  linkText: { fontWeight: '700', fontSize: 17, color: C.rust },
  social: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', minHeight: 56, borderRadius: 16, borderWidth: 2, borderBottomWidth: 5, borderColor: C.line, borderBottomColor: EDGE, backgroundColor: C.card, marginTop: 12 },
  or: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20, marginBottom: 2 },
  orLine: { flex: 1, height: 2, backgroundColor: C.line },
  orText: { fontSize: 15, fontWeight: '600', color: C.ink2 },
});
