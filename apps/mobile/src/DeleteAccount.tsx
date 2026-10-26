import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
export function DeleteAccount({ userId, getToken, pause, clear, signOut, pending, disabled }: {
  userId: string; getToken: () => Promise<string | null>; pause: () => Promise<void>; clear: () => Promise<void>;
  signOut: () => void; pending: boolean; disabled: boolean;
}) {
  const [confirming, setConfirming] = useState(pending);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [message, setMessage] = useState('');
  async function remove() {
    if (busy || text !== 'DELETE') return;
    setBusy(true); setMessage('');
    try {
      if (!accepted) {
        await pause();
        const token = await getToken();
        if (!token) throw new Error('Please sign in again to retry deletion. Uploads remain paused.');
        const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
        const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
        if (!url || !key) throw new Error('Account deletion is unavailable in this build.');
        const response = await fetch(`${url}/functions/v1/delete-account`, {
          method: 'POST', headers: { Authorization: `Bearer ${token}`, apikey: key, 'Content-Type': 'application/json' },
          body: JSON.stringify({ confirm: true, expectedUserId: userId }), signal: AbortSignal.timeout(30000),
        });
        if (!response.ok) throw new Error('Could not confirm deletion. Retry when connected; progress uploads remain paused.');
        const result = await response.json();
        if (!['deleted', 'pending'].includes(result.status)) throw new Error('Could not confirm deletion. Please retry.');
        setAccepted(true);
        setMessage(result.status === 'pending' ? 'Deletion requested. Server cleanup will retry automatically.' : 'Your account and cloud progress have been deleted.');
      }
      await clear();
      // Callback keeps completion/errors visible in the parent if sign-out fails.
      signOut();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Deletion could not be confirmed. Please retry.');
    } finally { setBusy(false); }
  }
  return <View style={styles.section}>
    <Text style={styles.title}>Delete account</Text>
    <Text style={styles.body}>Permanently delete your BanjoBrain sign-in account and all cloud practice progress. This cannot be undone. Local progress on this device will also be cleared.</Text>
    {!confirming ? <Pressable accessibilityRole="button" onPress={() => setConfirming(true)} disabled={disabled} style={styles.button}><Text style={styles.buttonText}>Delete my account…</Text></Pressable> : <>
      <Text style={styles.body}>Type DELETE to confirm. If the connection is interrupted, deletion may continue on the server. Local practice data is erased and uploads pause as soon as you submit.</Text>
      <TextInput accessibilityLabel="Type DELETE to confirm account deletion" value={text} onChangeText={setText} editable={!busy} autoCapitalize="characters" autoCorrect={false} returnKeyType="done" submitBehavior="blurAndSubmit" onSubmitEditing={Keyboard.dismiss} style={styles.input} />
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy || disabled || text !== 'DELETE' }} disabled={busy || disabled || text !== 'DELETE'} onPress={remove} style={[styles.button, (busy || disabled || text !== 'DELETE') && { opacity: 0.5 }]}><Text style={styles.buttonText}>{busy ? 'Requesting deletion…' : accepted ? 'Finish clearing this device' : 'Permanently delete my account'}</Text></Pressable>
      {!pending && !busy && <Pressable accessibilityRole="button" onPress={() => { setConfirming(false); setText(''); }} style={styles.button}><Text style={styles.buttonText}>Keep my account</Text></Pressable>}
    </>}
    {!!message && <Text accessibilityLiveRegion="polite" style={styles.body}>{message}</Text>}
    {pending && <Text style={styles.body}>If you cannot retry, you can sign out. Server cleanup continues only after the request has been accepted. Do not create a replacement account to check deletion.</Text>}
  </View>;
}
const styles = StyleSheet.create({
  section: { gap: 14, borderTopWidth: 1, borderColor: '#CFC6B5', paddingTop: 18 },
  title: { color: '#183A3D', fontSize: 23, fontWeight: '600' },
  body: { color: '#273D42', fontSize: 16, lineHeight: 24 },
  input: { borderWidth: 1, borderColor: '#7D8277', borderRadius: 8, padding: 14, minHeight: 48, fontSize: 17, color: '#142F38' },
  button: { minHeight: 48, padding: 14, borderRadius: 10, backgroundColor: '#A83F22', justifyContent: 'center' },
  buttonText: { color: '#FFF', textAlign: 'center', fontSize: 16, fontWeight: '600' },
});
