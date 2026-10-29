import { useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BackHandler, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEffect } from 'react';
type Step='splash'|'value'|'account';
export function Introduction({onSignIn,busy=false,message='',preview=false}:{onSignIn:()=>void;busy?:boolean;message?:string;preview?:boolean}){
  const [step,setStep]=useState<Step>('splash');
  useEffect(()=>{const listener=BackHandler.addEventListener('hardwareBackPress',()=>{if(step==='splash')return false;setStep(step==='account' ? 'value' : 'splash');return true;});return ()=>listener.remove();},[step]);
  const benefits=[
    {icon:'bulb-outline' as const,title:'Learn the patterns behind the music',detail:'Understand the relationship, not just a shape.',color:'#EABC53'},
    {icon:'swap-horizontal-outline' as const,title:'Apply them across the neck',detail:'Use the same idea in new positions.',color:'#395A44'},
    {icon:'musical-notes-outline' as const,title:'Build real banjo skills',detail:'Connect notes, frets, and chords.',color:'#355D70'},
  ];
  return <View style={s.shell}>
    {step!=='splash' && <View style={s.header}><Pressable accessibilityRole="button" accessibilityLabel={step==='value' ? 'Back to Get Started' : 'Back to Why BanjoBrain'} onPress={()=>setStep(step==='account' ? 'value' : 'splash')} style={s.back}><Ionicons accessible={false} aria-hidden name="chevron-back" size={24} color="#142F38" /></Pressable><Text style={s.label}>{step==='account' ? 'YOUR ACCOUNT' : 'BANJOBRAIN'}</Text></View>}
    <ScrollView key={step} contentContainerStyle={[s.content,step==='splash' && s.splash]}>
      {step==='splash' ? <>
        <Text accessibilityRole="header" accessibilityLabel="BanjoBrain" style={s.wordmark}>Banjo{'\n'}Brain</Text>
        <Text style={s.promise}>Real, practical music theory{ '\n'}for bluegrass banjo.</Text>
        <View style={s.stage}><View style={s.hillFar}/><View style={s.hillNear}/><View style={s.ground}/><Image source={require('../assets/mascot-guide.png')} style={s.splashMascot} resizeMode="contain" accessible={false}/></View>
      </> : step==='value' ? <>
        <Text accessibilityRole="header" style={s.headline}>Why BanjoBrain?</Text>
        <Text style={s.body}>Understand how music works on your banjo—and use what you learn wherever you play.</Text>
        <View style={s.benefits}>{benefits.map(item=><View style={s.benefit} key={item.title}><View style={[s.icon,{backgroundColor:item.color}]}><Ionicons accessible={false} aria-hidden name={item.icon} size={25} color={item.color==='#EABC53' ? '#142F38' : '#FFFFFF'}/></View><View style={s.copy}><Text style={s.title}>{item.title}</Text><Text style={s.caption}>{item.detail}</Text></View></View>)}</View>
        <View style={s.guide}><Image source={require('../assets/mascot-guide.png')} style={s.guideMascot} resizeMode="contain" accessible={false}/><View style={s.bubble}><Text style={s.caption}>Learn the rule. See the pattern. Put it to work.</Text></View></View>
      </> : <>
        <Text accessibilityRole="header" style={s.headline}>Your banjo, understood.</Text>
        <Text style={s.body}>Sign in to explore the BanjoBrain Learn library.</Text>
        <View style={s.accountGraphic}><Ionicons accessible={false} aria-hidden name="cloud-done-outline" size={72} color="#395A44"/><Image source={require('../assets/mascot-guide.png')} style={s.guideMascot} resizeMode="contain" accessible={false}/></View>
        <View style={s.accountNote}><Ionicons accessible={false} aria-hidden name="lock-closed-outline" size={22} color="#395A44"/><Text style={[s.caption,s.copy]}>Explore freely. There are no scores or completion requirements in these learning pages.</Text></View>
        {preview && <Text style={s.preview}>DESIGN PREVIEW · SIGN-IN IS SIMULATED{ '\n'}No account is created and no cloud data is changed.</Text>}
      </>}
      {!!message && <Text accessibilityLiveRegion="polite" style={s.error}>{message}</Text>}
    </ScrollView>
    <View style={s.footer}><Pressable accessibilityRole="button" accessibilityState={{disabled:busy}} disabled={busy} onPress={()=>step==='splash' ? setStep('value') : step==='value' ? setStep('account') : onSignIn()} style={[s.button,step==='splash' && s.navy,busy && {opacity:.5}]}><Text style={s.buttonText}>{step==='splash' ? 'Get Started' : step==='value' ? 'Next' : busy ? 'Opening sign-in…' : preview ? 'Enter app preview' : 'Sign in or create account'}</Text></Pressable><View style={s.dots}>{(['splash','value','account'] as const).map(item=><View key={item} style={[s.dot,step===item && s.dotActive]}/>)}</View></View>
  </View>;
}
const s=StyleSheet.create({shell:{flex:1,width:'100%',maxWidth:560,alignSelf:'center',backgroundColor:'#F7F1E5'},header:{height:56,flexDirection:'row',alignItems:'center',paddingHorizontal:12,gap:8},back:{width:44,height:44,justifyContent:'center',alignItems:'center'},label:{fontSize:11,fontWeight:'700',letterSpacing:1,color:'#395A44'},content:{padding:22,gap:18,flexGrow:1},splash:{paddingBottom:0,alignItems:'center'},wordmark:{fontFamily:'Caprasimo',fontSize:70,lineHeight:70,color:'#142F38',textAlign:'center',marginTop:24},promise:{fontSize:19,lineHeight:27,textAlign:'center',color:'#142F38'},headline:{fontFamily:'Caprasimo',fontSize:32,lineHeight:40,color:'#142F38'},body:{fontSize:16,lineHeight:24,color:'#273D42'},caption:{fontSize:13,lineHeight:20,color:'#405750'},title:{fontSize:15,fontWeight:'700',lineHeight:21,color:'#142F38'},benefits:{gap:20,marginTop:6},benefit:{flexDirection:'row',gap:14,alignItems:'center'},icon:{width:46,height:46,borderRadius:24,justifyContent:'center',alignItems:'center'},copy:{flex:1,gap:4},stage:{flex:1,minHeight:240,width:'100%',overflow:'hidden',borderRadius:24,justifyContent:'flex-end',alignItems:'center'},hillFar:{position:'absolute',width:'180%',height:180,bottom:-10,borderTopLeftRadius:180,borderTopRightRadius:220,backgroundColor:'#AEC7CB',transform:[{rotate:'-8deg'}]},hillNear:{position:'absolute',width:'170%',height:100,bottom:0,borderTopLeftRadius:150,borderTopRightRadius:180,backgroundColor:'#395A44',transform:[{rotate:'12deg'}]},ground:{position:'absolute',bottom:0,height:42,width:'100%',backgroundColor:'#E3B06C'},splashMascot:{width:245,height:245,marginBottom:10},guide:{flexDirection:'row',alignItems:'center',justifyContent:'center',marginTop:'auto'},guideMascot:{width:130,height:150},bubble:{backgroundColor:'#D6E3E7',padding:14,borderRadius:18,maxWidth:165},accountGraphic:{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:18,marginVertical:20},accountNote:{flexDirection:'row',gap:12,backgroundColor:'#E8ECDD',padding:16,borderRadius:16},preview:{fontSize:11,lineHeight:18,color:'#7D321E'},footer:{padding:20,gap:14},button:{backgroundColor:'#A83F22',minHeight:52,borderRadius:28,alignItems:'center',justifyContent:'center',padding:14},navy:{backgroundColor:'#234C60'},buttonText:{fontSize:16,fontWeight:'700',color:'#FFFFFF'},dots:{flexDirection:'row',justifyContent:'center',gap:8},dot:{width:7,height:7,borderRadius:4,backgroundColor:'#D5CBB9'},dotActive:{backgroundColor:'#234C60'},error:{fontSize:14,color:'#7D321E',lineHeight:21}});
