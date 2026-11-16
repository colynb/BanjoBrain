import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C, chunky } from './theme';
import { Btn, Display, Press } from './ui';
import { Bar, Header, NavLabel, type Nav } from './chrome';
import { showTune } from './sheets';
import { SoundCredits } from '../SoundCredits';
import { DeleteAccount } from '../DeleteAccount';

export type Account = {
  userId: string; name?: string | null; email?: string | null; initials: string;
  getToken: () => Promise<string | null>; signOut: () => Promise<void>;
  pauseForDeletion: () => Promise<void>; clearDeleted: () => Promise<void>; deleting: boolean; busy: boolean;
};

export function AccountScreen({ nav, account }: { nav: Nav; account: Account }) {
  const [page, setPage] = useState<'credits' | 'delete' | null>(null), [leaving, setLeaving] = useState(false), [msg, setMsg] = useState('');
  const out = async () => { setLeaving(true); setMsg(''); try { await account.signOut(); } catch { setMsg('Could not sign out. Check your connection and try again.'); setLeaving(false); } };
  const row = (title: string, onPress: () => void, danger?: boolean) => <Press onPress={onPress} style={a.row}><Text style={[a.rowText, danger && { color: C.rust }]}>{title}</Text><Text style={a.chev}>›</Text></Press>;
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <Header bg={C.navy} onBack={() => (page ? setPage(null) : nav.pop())} center={<NavLabel>{page === 'credits' ? 'Sound credits' : page === 'delete' ? 'Delete account' : 'Account'}</NavLabel>} />
    <ScrollView contentContainerStyle={{ padding: 20, paddingTop: page ? 20 : 0, paddingBottom: 32, gap: 12 }} keyboardShouldPersistTaps="handled">
      {page === 'credits' ? <SoundCredits initiallyOpen />
        : page === 'delete' ? <DeleteAccount userId={account.userId} getToken={account.getToken} pause={account.pauseForDeletion} clear={account.clearDeleted} signOut={() => void out()} pending={account.deleting} disabled={account.busy || leaving} />
          : <>
            <View style={a.top}>
              <View style={a.avatar}><Text style={{ color: C.ink, fontWeight: '800', fontSize: 31.5 }}>{account.initials}</Text></View>
              <Display size={30} style={{ textAlign: 'center', color: C.cream }}>{account.name || 'Your account'}</Display>
              {!!account.email && <Text style={{ fontSize: 17, fontWeight: '600', color: C.sky }}>{account.email}</Text>}
            </View>
            <Text style={a.body}>You're signed in, so BanjoBrain remembers where you are in each chapter on this device. Explore freely: nothing is scored.</Text>
            <View style={a.list}>
              {row('Tune your banjo', showTune)}
              {row('Sound credits', () => setPage('credits'))}
              {__DEV__ && row('Break player (dev test)', () => nav.push('break'))}
              {row('Delete account', () => setPage('delete'), true)}
            </View>
            {!!msg && <Text accessibilityLiveRegion="polite" style={{ color: C.rustd, fontSize: 16 }}>{msg}</Text>}
          </>}
    </ScrollView>
    {!page && <Bar><Btn title={leaving ? 'Signing out…' : 'Sign out'} disabled={leaving} onPress={() => void out()}>{leaving ? <ActivityIndicator color={C.ink} /> : undefined}</Btn></Bar>}
  </KeyboardAvoidingView>;
}
const a = StyleSheet.create({
  top: { alignItems: 'center', gap: 8, backgroundColor: C.navy, marginTop: -600, paddingTop: 600, marginHorizontal: -20, paddingBottom: 26, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, marginBottom: 8 },
  avatar: { width: 92, height: 92, borderRadius: 46, backgroundColor: C.mustard, alignItems: 'center', justifyContent: 'center' },
  body: { fontSize: 17, lineHeight: 25.5, color: C.body, textAlign: 'center', marginBottom: 6 },
  list: { backgroundColor: C.card, borderRadius: 18, overflow: 'hidden', ...chunky },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingHorizontal: 16, borderBottomWidth: 2, borderBottomColor: C.line },
  rowText: { flex: 1, fontSize: 18.5, fontWeight: '600', color: C.ink },
  chev: { fontSize: 23, fontWeight: '600', color: C.ink },
});
