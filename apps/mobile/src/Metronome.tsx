import { useEffect, useRef, useState } from 'react';
import { useKeepAwake } from 'expo-keep-awake';
import { AppState, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { MetronomeEngine } from './metronome-engine';
import { MAX_BPM, MIN_BPM } from './metronome-timing';

function KeepPracticeAwake() { useKeepAwake('banjobrain-metronome',{suppressDeactivateWarnings:true});return null; }
export function Metronome({bpm:controlledBpm,onBpmChange,subdivisions:controlledSubdivisions,onSubdivisionsChange,enabled=true}:{bpm?:number;onBpmChange?:(bpm:number)=>void;subdivisions?:boolean;onSubdivisionsChange?:(value:boolean)=>void;enabled?:boolean}={}) {
  const [localBpm,setLocalBpm]=useState(60),[active,setActive]=useState(false),[loading,setLoading]=useState(false);
  const bpm=controlledBpm ?? localBpm;
  function changeBpm(value:number){setLocalBpm(value);onBpmChange?.(value);}
  useEffect(()=>{if(!enabled)stop();},[enabled]);
  const [localSubdivisions,setLocalSubdivisions]=useState(true);
  const subdivisions=controlledSubdivisions ?? localSubdivisions;
  function setSubdivisions(value:boolean){setLocalSubdivisions(value);onSubdivisionsChange?.(value);}
  const [display,setDisplay]=useState({phase:'ready',beat:0,bar:0,subdivision:0}),[error,setError]=useState('');
  const engine=useRef<MetronomeEngine|null>(null),generation=useRef(0);
  function stop() { generation.current++;engine.current?.stop();engine.current=null;setActive(false);setLoading(false);setDisplay({phase:'ready',beat:0,bar:0,subdivision:0}); }
  useEffect(()=>{
    const listener=AppState.addEventListener('change',state=>{if(state!=='active')stop();});
    return ()=>{generation.current++;engine.current?.stop();listener.remove();};
  },[]);
  useEffect(()=>{
    if(!active)return;
    // Display polling only. The native audio loop and count-in do not use this timer.
    const timer=setInterval(()=>{if(engine.current)setDisplay(engine.current.position());},80);
    return ()=>clearInterval(timer);
  },[active]);
  async function start() {
    if(loading || active || !enabled)return;
    const ticket=++generation.current;setLoading(true);setError('');
    try {
      // Lazy import avoids crashing the rest of the app if accidentally opened in Expo Go.
      const runtime:typeof import('./metronome-engine')=require('./metronome-engine');
      const {MetronomeEngine}=runtime;
      if(ticket!==generation.current)return;
      const next=new MetronomeEngine(bpm,stop,subdivisions);engine.current=next;
      await next.start();
      if(ticket!==generation.current){next.stop();return;}
      setActive(true);setLoading(false);
    }catch(error){if(__DEV__)console.warn('Metronome startup failed:',error);if(ticket===generation.current){stop();setError('Could not start the metronome. Use the BanjoBrain development build and try again.');}}
  }
  return <View style={styles.panel}>
    {active && Platform.OS!=='web' && <KeepPracticeAwake />}
    <View style={styles.row}><Text style={styles.label}>Metronome</Text><Text style={styles.caption}>4-bar count-off</Text></View>
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel="Decrease tempo by 5 BPM" accessibilityState={{disabled:active || loading || bpm<=MIN_BPM}} disabled={active || loading || bpm<=MIN_BPM} onPress={()=>changeBpm(Math.max(MIN_BPM,bpm-5))} style={styles.control}><Ionicons name="remove" size={23} color="#142F38" /></Pressable>
      <Text accessibilityLabel={`${bpm} foot taps per minute`} style={styles.tempo}>{bpm} <Text style={styles.caption}>BPM</Text></Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Increase tempo by 5 BPM" accessibilityState={{disabled:active || loading || bpm>=MAX_BPM}} disabled={active || loading || bpm>=MAX_BPM} onPress={()=>changeBpm(Math.min(MAX_BPM,bpm+5))} style={styles.control}><Ionicons name="add" size={23} color="#142F38" /></Pressable>
      <Pressable accessibilityRole="button" disabled={!enabled} accessibilityState={{disabled:!enabled}} accessibilityLabel={active || loading ? 'Stop metronome' : 'Start metronome with four-bar count-off'} onPress={active || loading ? stop : ()=>{void start();}} style={styles.play}><Ionicons name={active || loading ? 'stop' : 'play'} size={21} color="#FFFFFF" /></Pressable>
    </View>
    <Text style={styles.caption}>Bluegrass BPM · 2 foot taps per measure</Text>
    <View style={styles.row}><Text style={styles.caption}>Lighter in-between clicks</Text><Switch accessibilityLabel="Lighter in-between clicks" value={subdivisions} onValueChange={setSubdivisions} disabled={active || loading} trackColor={{false:'#DAD2C2',true:'#395A44'}} /></View>
    <View style={styles.beats} accessible accessibilityLabel={active ? display.phase==='ready' ? 'Get ready' : `${display.phase==='count-in' ? `Count-off bar ${display.bar} of 4` : 'Playing'}, beat ${display.beat}` : 'Metronome stopped'}>
      {(subdivisions ? [0,1,2,3] : [0,2]).map(slot=>{
        const current=display.beat===Math.floor(slot/2)+1 && (!subdivisions || display.subdivision===slot%2);
        return <View key={slot} style={[styles.dot,current && styles.current]}><Text style={[styles.number,current && styles.currentText]}>{slot%2 ? '&' : slot/2+1}</Text></View>;
      })}
      <Text style={styles.caption}>{loading ? 'Preparing…' : active ? display.phase==='count-in' ? `Count off · ${display.bar}/4` : display.phase==='ready' ? 'Get ready' : 'Play' : 'BPM follows your foot tap.'}</Text>
    </View>
    {active && <Text style={styles.caption}>Stop to change tempo. Start gives you a fresh count-off.</Text>}
    {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
  </View>;
}
const styles=StyleSheet.create({panel:{gap:8,paddingVertical:14,borderTopWidth:1,borderBottomWidth:1,borderColor:'#DAD2C2'},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},label:{fontSize:16,fontWeight:'700',color:'#142F38'},caption:{fontSize:12,lineHeight:18,color:'#4E625A'},control:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:24,backgroundColor:'#EAE1CF'},tempo:{fontSize:26,fontWeight:'700',color:'#142F38'},play:{minWidth:48,minHeight:48,alignItems:'center',justifyContent:'center',backgroundColor:'#A83F22',borderRadius:24},beats:{flexDirection:'row',alignItems:'center',gap:6,flexWrap:'wrap'},dot:{width:26,height:26,borderRadius:13,backgroundColor:'#D6E3E7',alignItems:'center',justifyContent:'center'},current:{backgroundColor:'#395A44'},number:{fontSize:12,color:'#142F38'},currentText:{color:'#FFFFFF'},error:{fontSize:14,lineHeight:20,color:'#7D321E'}});
