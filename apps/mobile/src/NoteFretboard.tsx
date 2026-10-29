import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, ScrollView, Pressable, StyleSheet, Text, View } from 'react-native';
import type {ScrollViewInstance} from 'react-native';
import Svg,{Circle,Line,Path,Rect,Text as SvgText} from 'react-native-svg';
import { setAudioModeAsync,useAudioPlayer,useAudioPlayerStatus } from 'expo-audio';
import { banjoSamples } from './banjo-samples';
import {continuousBoardWidth,fretWireX,revealFretOffset} from './fretboard-layout';
import {pitchAt,samePosition,type Position,type BanjoString} from './pitch-model';
import {neckParts,rangePositions,noteDisplay,type NeckPart} from './neck-lesson';
function NoteSound({position}:{position:Position}){
  const source=banjoSamples[pitchAt(position).label];
  const player=useAudioPlayer(source,{downloadFirst:true}),status=useAudioPlayerStatus(player),played=useRef(false);
  const [error,setError]=useState('');
  useEffect(()=>{let live=true;if(status.isLoaded && !played.current){played.current=true;void setAudioModeAsync({playsInSilentMode:true,allowsRecording:false,shouldPlayInBackground:false,interruptionMode:'mixWithOthers'}).then(()=>{if(live){player.volume=.7;player.play();}}).catch(()=>{if(live)setError('Reference sound is unavailable. You can keep practicing.');});}const listener=AppState.addEventListener('change',state=>{if(state!=='active'){live=false;player.pause();}});return ()=>{live=false;listener.remove();};},[status.isLoaded,player]);
  return status.error || error ? <Text accessibilityLiveRegion="polite" style={s.caption}>{error || 'Could not load the reference sound.'}</Text> : !status.isLoaded ? <Text style={s.caption}>Loading reference sound…</Text> : null;
}
export function NoteFretboard({part=0,continuous=false,selections,examples=[],onSelect,disabled=false,activeString,allowStringSelection=false,muteFifth=false,silent=false}:{part?:NeckPart;continuous?:boolean;selections:Position[];examples?:Position[];onSelect:(p:Position)=>void;disabled?:boolean;activeString?:BanjoString;allowStringSelection?:boolean;muteFifth?:boolean;silent?:boolean;selectedString?:BanjoString;onStringChange?:(s:BanjoString)=>void}){
  const [sound,setSound]=useState<{position:Position;id:number}|null>(null),counter=useRef(0);
  const range=continuous?{min:0,max:12}:neckParts[part],leftFret=range.min===0 ? 0 : range.min-1,boardWidth=continuous?continuousBoardWidth:420,end=boardWidth-12;
  const scroll=useRef<ScrollViewInstance>(null),offset=useRef(0),[viewport,setViewport]=useState(0);
  const wire=(f:number)=>fretWireX(f,leftFret,range.max,boardWidth);
  const point=(p:Position)=>p.string===5 && p.fret===5 ? wire(5) : p.fret===0 ? 27 : (wire(p.fret-1)+wire(p.fret))/2;
  const y=(string:number)=>40+40*string;
  const positions=continuous?[...rangePositions(0),...rangePositions(1)]:rangePositions(part),last=selections.at(-1);
  useEffect(()=>{if(!continuous||!last)return;const next=revealFretOffset(point(last),viewport,offset.current,boardWidth);if(next!==offset.current){offset.current=next;scroll.current?.scrollTo({x:next,animated:true});}},[continuous,last?.string,last?.fret,viewport]);
  function tap(p:Position){if(disabled || (muteFifth && p.string===5) || (activeString && !allowStringSelection && p.string!==activeString))return;onSelect(p);if(!silent)setSound({position:p,id:++counter.current});}
  const lower=continuous||part===0;
  const fifthStart=lower ? wire(5) : 50;
  return <View style={s.panel}>
    <ScrollView ref={scroll} horizontal={continuous} scrollEnabled={continuous} nestedScrollEnabled showsHorizontalScrollIndicator={continuous} onLayout={e=>setViewport(e.nativeEvent.layout.width)} onScroll={e=>{offset.current=e.nativeEvent.contentOffset.x;}} scrollEventThrottle={16} style={continuous?s.scroll:undefined} contentContainerStyle={!continuous?{width:'100%'}:undefined}>
    <View style={continuous?{width:boardWidth,height:300}:s.board}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${boardWidth} 300`} accessible={false} aria-hidden>
        <Path d={lower ? `M 50 60 H ${end} V 260 H ${wire(5)} V 220 H 50 Z` : `M 50 60 H ${end} V 260 H 50 Z`} fill="#FFFCF5" stroke="#142F38" strokeWidth={2}/>
        {activeString && !(muteFifth&&activeString===5) && <Rect x={activeString===5?fifthStart:50} y={y(activeString)-18} width={end-(activeString===5?fifthStart:50)} height={36} fill="#D6E3E7"/>}
        {[3,5,7,9,12].filter(f=>f>leftFret&&f<=range.max).map(f=><Circle key={`inlay${f}`} cx={(wire(f-1)+wire(f))/2} cy={140} r={3} fill="#C7CCBF"/>)}
        {Array.from({length:range.max-leftFret+1},(_,i)=>leftFret+i).map(f=><Line key={f} x1={wire(f)} x2={wire(f)} y1={60} y2={!lower || f>=5 ? 260 : 220} stroke={f===0?'#142F38':'#BAC3BA'} strokeWidth={f===0 ? 4 : 1.5}/>)}
        {([1,2,3,4,5] as const).map(n=><Line key={n} x1={n===5 ? fifthStart : lower ? 22 : 50} x2={end} y1={y(n)} y2={y(n)} stroke={muteFifth && n===5 ? '#B6B6AA' : activeString && n!==activeString ? '#9CABA4' : '#142F38'} strokeWidth={n===activeString ? 3 : n===4 ? 2 : 1.4}/>)}
        {lower && ([1,2,3,4] as const).map(n=><Circle key={`open${n}`} cx={27} cy={y(n)} r={5} fill="#F7F1E5" stroke="#142F38"/>)}
        {Array.from({length:range.max-range.min+1},(_,i)=>range.min+i).map(f=><SvgText key={f} x={f===0 ? 27 : (wire(f-1)+wire(f))/2} y={40} fontSize={14} textAnchor="middle" fill="#142F38">{f===0 ? 'open' : f}</SvgText>)}
        {([1,2,3,4,5] as const).map(n=><SvgText key={n} x={6} y={y(n)+5} fontSize={16} fill="#142F38">{n}</SvgText>)}
        {lower && <Circle cx={wire(5)} cy={y(5)} r={6} fill={muteFifth ? '#B6B6AA' : '#EABC53'} stroke="#142F38"/>}
        {!continuous && <SvgText x={boardWidth/2} y={289} fontSize={12} textAnchor="middle" fill="#405750">{lower ? 'Short 5th string starts at fret 5 · open G4' : 'Frets 8–12 · short 5th string continues from fret 5'}</SvgText>}
        {examples.map((p,i)=><Circle key={`ex${i}`} cx={point(p)} cy={y(p.string)} r={11} fill="#395A44"/>)}
        {examples.filter(p=>!last || !samePosition(p,last)).map((p,i)=><SvgText key={`n${i}`} x={point(p)} y={y(p.string)-16} textAnchor="middle" fontSize={11} fill="#395A44">{noteDisplay[pitchAt(p).name]}</SvgText>)}
        {last && <><Circle cx={point(last)} cy={y(last.string)} r={13} stroke="#A83F22" strokeWidth={2} fill="#A83F22"/><SvgText x={point(last)} y={y(last.string)+4} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#FFFFFF">{pitchAt(last).name.replace('#','♯')}</SvgText></>}
      </Svg>
      {positions.filter(p=>(!muteFifth || p.string!==5) && (!activeString || allowStringSelection || p.string===activeString)).map(p=>{
        let left=p.fret===0 ? 10 : wire(p.fret-1),right=p.fret===0 ? 50 : wire(p.fret);
        if(p.string===5 && p.fret===5){left=wire(5)-16;right=wire(5)+2;}
        if(p.string===5 && p.fret===6)left+=2;
        const chosen=!!last && samePosition(last,p);
        return <Pressable key={`${p.string}-${p.fret}`} accessibilityRole="button" accessibilityLabel={`String ${p.string}, ${p.string===5 && p.fret===5 ? 'open at physical fret 5' : p.fret===0 ? 'open' : `fret ${p.fret}`}${chosen || examples.some(example=>samePosition(example,p)) ? `, ${noteDisplay[pitchAt(p).name]} octave ${pitchAt(p).octave}` : ''}`} accessibilityState={{disabled,selected:chosen}} disabled={disabled} onPress={()=>tap(p)} style={({pressed})=>({position:'absolute',left:`${left/boardWidth*100}%`,top:`${(y(p.string)-17)/300*100}%`,width:`${(right-left)/boardWidth*100}%`,height:`${34/300*100}%`,backgroundColor:pressed ? '#A83F2233' : 'transparent'})}/>;
      })}
    </View>
    </ScrollView>
    {continuous && <Text style={s.caption}>Open–12 · swipe the neck to explore. Piano selections bring the matching fret into view.</Text>}
    <Text style={s.caption}>{muteFifth ? 'The short fifth string starts at fret 5 and is muted while we explore the long strings.' : 'Tap a string/fret position to hear its note. The fifth string has no playable positions below fret 5.'}</Text>
    {sound && <NoteSound key={sound.id} position={sound.position}/>}
  </View>;
}
const s=StyleSheet.create({panel:{gap:8},scroll:{borderWidth:1,borderColor:'#D6DCD3',borderRadius:14,backgroundColor:'#FFFCF5'},board:{width:'100%',aspectRatio:420/300},caption:{fontSize:12,lineHeight:18,color:'#405750'}});
