import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import credits from '../assets/audio/piano/credits.json';
import banjoCredits from '../assets/audio/banjo/credits.json';
export function SoundCredits({ initiallyOpen=false }: { initiallyOpen?:boolean }) {
  const [open,setOpen]=useState(initiallyOpen);
  const [message,setMessage]=useState('');
  const body={fontSize:15,lineHeight:23,color:'#273D42'};
  async function visit(url:string) { try {await Linking.openURL(url);} catch {setMessage('Could not open the link. Please try again.');} }
  return <View style={{gap:12}}>
    <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={() => setOpen(!open)} style={{minHeight:44,justifyContent:'center'}}><Text style={{...body,textDecorationLine:'underline'}}>Sound credits</Text></Pressable>
    {open && <>
      <Text style={body}>{banjoCredits.attribution}</Text><Text style={body}>{banjoCredits.changes}</Text><Text style={body}>{credits.attribution}</Text><Text style={body}>{credits.sampleLicense}</Text><Text style={body}>{credits.changes}</Text>
      <Pressable accessibilityRole="link" onPress={() => {void visit(credits.sourceUrl);}} style={{minHeight:44,justifyContent:'center'}}><Text style={body}>View sample source</Text></Pressable>
      <Pressable accessibilityRole="link" onPress={() => {void visit(credits.licenseUrl);}} style={{minHeight:44,justifyContent:'center'}}><Text style={body}>Read CC BY 3.0 license</Text></Pressable>
      <Text style={body}>{credits.repositoryLicense}</Text>
    </>}
    {!!message && <Text accessibilityLiveRegion="polite" style={body}>{message}</Text>}
  </View>;
}
