import { useMemo, useState } from 'react';
import { useFonts } from 'expo-font';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ClerkProvider, useAuth, useSession, useUser } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { useHostedAuth } from '@clerk/expo/hosted-auth';
import { createProgressClient } from './src/backend';
import { useProgress } from './src/use-progress';
import { MobileExperience } from './src/MobileExperience';
import { Introduction } from './src/Introduction';
import { DesignPreview } from './src/DesignPreview';

export default function App() {
  const [fontsLoaded,fontError]=useFonts({Caprasimo:require('./assets/fonts/Caprasimo-Regular.ttf')});
  const publishableKey=process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if(!fontsLoaded && !fontError)return <View style={s.safe} />;
  if(__DEV__ && (process.env.EXPO_PUBLIC_DESIGN_PREVIEW==='1' || (Platform.OS==='web' && typeof window!=='undefined' && new URLSearchParams(window.location.search).has('design-preview'))))return <SafeAreaProvider><DesignPreview /></SafeAreaProvider>;
  return <SafeAreaProvider>{publishableKey ? <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}><AuthenticatedApp /></ClerkProvider> : <SafeAreaView style={s.safe}><View style={s.page}><Text style={s.brand}>BANJOBRAIN</Text><Text accessibilityRole="header" style={s.headline}>A little setup first.</Text><Text style={s.body}>Sign-in is unavailable. Configure the Clerk publishable key for this development build.</Text></View></SafeAreaView>}</SafeAreaProvider>;
}
function AuthenticatedApp() {
  const {isLoaded,isSignedIn,sessionId,userId,getToken,signOut}=useAuth({treatPendingAsSignedOut:false});
  const {user}=useUser(),{session}=useSession(),{startHostedAuth}=useHostedAuth();
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
  async function openSignIn(){
    setBusy(true);setMessage('');
    try{const {createdSessionId}=await startHostedAuth();if(!createdSessionId)setMessage('Sign-in was cancelled. You can try again when you’re ready.');}
    catch{setMessage('Could not complete sign-in. Check your connection and try again.');}
    finally{setBusy(false);}
  }
  async function leave(){
    setBusy(true);setMessage('');
    try{await signOut({sessionId:sessionId ?? undefined});}
    catch{setMessage('Could not sign out. Please try again.');}
    finally{setBusy(false);}
  }
  return <SafeAreaView style={s.safe}>
    <StatusBar style="dark" />
    {isLoaded && isSignedIn && session?.status==='active' ? <AccountContent key={sessionId ?? userId} userId={userId!} email={user?.primaryEmailAddress?.emailAddress} getToken={getToken} busy={busy} signOut={leave} /> : !isLoaded ? <View style={s.page}><Text style={s.body}>Restoring your account…</Text></View> : isSignedIn ? <View style={s.page}><Text style={s.body}>Finish account verification to continue.</Text></View> : <Introduction onSignIn={openSignIn} busy={busy} message={message} />}
    {!!message && isSignedIn && <Text accessibilityLiveRegion="polite" style={s.notice}>{message}</Text>}
  </SafeAreaView>;
}
function AccountContent(props:{userId:string;email?:string;getToken:()=>Promise<string|null>;busy:boolean;signOut:()=>void}) {
  const client=useMemo(()=>createProgressClient(props.getToken),[props.getToken]);
  const progress=useProgress(props.userId,client);
  return <MobileExperience {...props} progress={progress} />;
}
const s=StyleSheet.create({safe:{flex:1,backgroundColor:'#F7F1E5'},page:{padding:20,gap:22,width:'100%',maxWidth:560,alignSelf:'center',flexGrow:1},brand:{color:'#183A3D',fontWeight:'700',fontSize:16,letterSpacing:3},eyebrow:{color:'#395A44',fontWeight:'700',fontSize:12,letterSpacing:1.5},headline:{color:'#142F38',fontFamily:'Caprasimo',fontSize:38,lineHeight:45},body:{color:'#273D42',fontSize:17,lineHeight:25},section:{paddingVertical:18,gap:16,borderTopColor:'#DAD2C2',borderTopWidth:1},title:{color:'#183A3D',fontSize:23,fontWeight:'600'},button:{backgroundColor:'#A83F22',borderRadius:28,minHeight:50,padding:14,justifyContent:'center',alignItems:'center'},buttonText:{color:'#FFFFFF',fontSize:16,fontWeight:'600',textAlign:'center'},notice:{color:'#7D321E',fontSize:15,lineHeight:23,padding:16}});
