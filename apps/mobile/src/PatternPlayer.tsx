import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Fretboard } from './Fretboard';
import { Metronome } from './Metronome';
import { voicings } from './lessons';
import type { PatternLesson } from './pattern-lesson';
import { checkPatternAnswer, selectPatternAnswer } from './pattern-workout';
import { advanceWorkout, validateWorkout, workoutResult, type Workout } from './workout';
import type { CompletedSession } from './progress';
export function PatternPlayer({lesson,state,userId,busy,save,finish,status}:{lesson:PatternLesson;state:Workout;userId:string;busy:boolean;save:(s:Workout)=>Promise<void>;finish:(s:CompletedSession)=>Promise<void>;status:string}){
  const [working,setWorking]=useState(false),[error,setError]=useState(''),[hint,setHint]=useState(false);
  const scroll=useRef<ScrollViewInstance>(null);
  useEffect(()=>{setHint(false);scroll.current?.scrollTo({y:0,animated:false});},[state.phase,state.pattern?.learnPage]);
  async function act(action:()=>Promise<void>){if(busy || working)return;setWorking(true);setError('');try{await action();}catch{setError('Could not save this step. Your last saved step is kept. Try again.');}finally{setWorking(false);}}
  try{validateWorkout(state,userId,lesson);}catch{return <Text style={s.body}>This saved preview needs its original content version. Your data is kept.</Text>;}
  const p=state.pattern!,learn=state.phase==='learn',complete=state.phase==='summary',guided=state.phase==='practice';
  const concept=learn && p.learnPage==='concept';
  const q=guided ? lesson.guided : lesson.independent,correct=p.checked && p.selection===q.answerIndex;
  const disabled=busy || working;
  const board=voicings.find(v=>v.id===(learn ? lesson.guided.sourceVoicing : correct ? q.targetVoicing : q.sourceVoicing))!;
  const next=()=>act(()=>save(advanceWorkout(state,lesson,new Date().toISOString())));
  const label=complete ? 'Save & return to Today' : learn ? concept ? 'See it on the neck' : 'Apply the rule' : correct ? guided ? 'Try it independently' : 'See what you did' : 'Check answer';
  return <View style={s.fill}>
    <ScrollView ref={scroll} style={s.fill} contentContainerStyle={[s.page,complete && s.completePage]} keyboardShouldPersistTaps="handled">
      <Text style={[s.preview,complete && {color:'#EABC53'}]}>PREVIEW LESSON · MUSICAL CONTENT NOT VALIDATED</Text>
      <Text style={[s.steps,complete && s.lightText]}>{complete ? 'Learn ✓   →   Play ✓   →   Check ✓' : `Learn${learn ? ' •' : ' ✓'}   →   Play${guided ? ' •' : !learn ? ' ✓' : ''}   →   Check${state.phase==='quiz' ? ' •' : ''}`}</Text>
      <Text accessibilityRole="header" style={[s.headline,complete && s.lightText]}>{complete ? 'Pattern applied.' : learn ? concept ? 'Keep the relationship.' : 'One move. New root.' : guided ? 'Move it together.' : 'Move it back.'}</Text>
      {complete ? <>
        <Ionicons accessible={false} aria-hidden name="star" size={32} color="#EABC53" style={{alignSelf:'center'}}/><Image source={require('../assets/mascot-guide.png')} style={s.mascot} resizeMode="contain" accessible={false} />
        <Text style={[s.body,s.lightText]}>{lesson.capability}</Text>
        <View style={s.feedback}><Text style={s.body}>You corrected or confirmed both in-app answers.</Text><Text style={s.caption}>{workoutResult(state,lesson).correct} of 2 correct on the first attempt.</Text></View>
        <Text style={[s.caption,s.lightText]}>This is practice with one example, not proof of mastery. BanjoBrain hasn’t listened to or assessed your playing.</Text>
      </> : <>
        {(!learn || concept) && <Text style={s.body}>{learn ? lesson.rule : q.prompt}</Text>}
        {concept ? <><View style={s.ruleCard}><Text style={s.ruleNumber}>Every played note</Text><Ionicons accessible={false} aria-hidden name="arrow-down" size={24} color="#395A44"/><Text style={s.ruleNumber}>The same fret movement</Text><Ionicons accessible={false} aria-hidden name="arrow-down" size={24} color="#395A44"/><Text style={s.ruleNumber}>The same relationship</Text></View><View style={s.conceptGuide}><Image source={require('../assets/mascot-guide.png')} style={s.mascot} resizeMode="contain" accessible={false}/><Text style={[s.caption,{flex:1}]}>Keep the pattern together as you move it.</Text></View></> : <><Text style={s.feedbackTitle}>{board.name}</Text><Fretboard voicing={board} compact compactAudio disabled={disabled} /></>}
        {learn ? !concept && <><Text style={s.body}>{lesson.example}</Text><View style={s.feedback}><Text style={s.body}>Root C · third E · fifth G</Text><Text style={s.caption}>Green marks the root. Move the root and all the other played notes together.</Text></View></> : <>
          <Text style={s.caption}>{correct ? 'Resulting position' : `Starting position: fret ${q.sourceFret}`} · short fifth string silent</Text>
          <View style={s.choices}>{q.choices.map((fret,index)=><Pressable key={fret} accessibilityRole="radio" aria-checked={p.selection===index} accessibilityState={{checked:p.selection===index,disabled:disabled || correct}} disabled={disabled || correct} onPress={()=>{void act(()=>save(selectPatternAnswer(state,lesson,index)));}} style={[s.choice,p.selection===index && s.selected]}><Text style={[s.choiceText,p.selection===index && {color:'#FFFFFF'}]}>Fret {fret}</Text></Pressable>)}</View>
          {guided && !correct && <Pressable accessibilityRole="button" onPress={()=>setHint(!hint)} style={s.hint}><Text style={s.link}>{hint ? 'Hide hint' : 'Show hint'}</Text></Pressable>}
          {hint && guided && <Text style={s.caption}>{q.hint}</Text>}
          {p.checked && <View accessibilityLiveRegion="polite" style={s.feedback}><Text style={s.feedbackTitle}>{correct ? 'That’s the relationship.' : 'Try the same movement on every note.'}</Text><Text style={s.body}>{correct ? q.explanation : q.hint}</Text>{!correct && <Text style={s.caption}>Choose another position, then check again.</Text>}</View>}
          {guided && <><Text style={s.caption}>On your banjo, move the whole shape and play slowly. The answer check below checks your choice, not your sound.</Text><Metronome /></>}
        </>}
      </>}
      {!!error && <Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text>}
      {status.startsWith('Could not') && <Text accessibilityLiveRegion="polite" style={s.error}>{status}</Text>}
    </ScrollView>
    <View style={[s.footer,complete && {backgroundColor:'#173C4C',borderTopColor:'#355D70'}]}>{learn && !concept && <Pressable accessibilityRole="button" disabled={disabled} onPress={()=>{void act(()=>save({...state,pattern:{...p,learnPage:'concept'}}));}} style={s.backAction}><Text style={s.backText}>Back</Text></Pressable>}<Pressable accessibilityRole="button" accessibilityState={{disabled:disabled || (!learn && !complete && !correct && (p.selection===null || p.checked))}} disabled={disabled || (!learn && !complete && !correct && (p.selection===null || p.checked))} onPress={()=>{if(complete)void act(()=>finish(workoutResult(state,lesson)));else if(learn || correct)void next();else void act(()=>save(checkPatternAnswer(state,lesson)));}} style={({pressed})=>[s.button,(pressed || disabled || (!learn && !complete && !correct && (p.selection===null || p.checked))) && {opacity:.45}]}><Text style={s.buttonText}>{working ? 'Saving…' : label}</Text></Pressable></View>
  </View>;
}
const s=StyleSheet.create({completePage:{backgroundColor:'#173C4C',flexGrow:1},lightText:{color:'#F7F1E5'},ruleCard:{padding:20,gap:12,alignItems:'center',borderRadius:18,backgroundColor:'#E9E9DC'},ruleNumber:{fontSize:19,fontWeight:'700',color:'#142F38',textAlign:'center'},conceptGuide:{flexDirection:'row',alignItems:'center',gap:12},fill:{flex:1},page:{padding:20,gap:12,paddingBottom:28},preview:{fontSize:10,lineHeight:16,fontWeight:'700',color:'#7D321E'},steps:{fontSize:13,color:'#395A44',fontWeight:'700'},headline:{fontFamily:'Caprasimo',fontSize:32,lineHeight:39,color:'#142F38'},body:{fontSize:16,lineHeight:24,color:'#273D42'},caption:{fontSize:13,lineHeight:20,color:'#4E625A'},feedback:{padding:16,gap:8,borderRadius:16,backgroundColor:'#DFE9DA'},feedbackTitle:{fontWeight:'700',fontSize:16,color:'#395A44'},choices:{flexDirection:'row',gap:10},choice:{flex:1,minHeight:52,borderRadius:14,borderWidth:1,borderColor:'#395A44',alignItems:'center',justifyContent:'center'},selected:{backgroundColor:'#395A44'},choiceText:{fontSize:16,fontWeight:'700',color:'#142F38'},hint:{minHeight:44,justifyContent:'center'},link:{fontSize:15,fontWeight:'600',color:'#395A44'},backAction:{minHeight:52,minWidth:68,padding:14,borderRadius:28,backgroundColor:'#E9E3D6',alignItems:'center',justifyContent:'center'},backText:{fontSize:15,fontWeight:'600',color:'#142F38'},footer:{flexDirection:'row',gap:10,padding:16,borderTopWidth:1,borderTopColor:'#DAD2C2',backgroundColor:'#F7F1E5'},button:{flex:1,minHeight:52,padding:14,borderRadius:28,backgroundColor:'#A83F22',justifyContent:'center',alignItems:'center'},buttonText:{fontSize:16,fontWeight:'700',color:'#FFFFFF'},error:{color:'#7D321E',fontSize:14,lineHeight:22},mascot:{height:150,width:150,alignSelf:'center'}});
