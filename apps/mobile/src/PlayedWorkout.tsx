import { useEffect,useRef,useState } from 'react';
import { AppState,Platform,Image,Pressable,ScrollView,StyleSheet,Text,View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { NoteFretboard } from './NoteFretboard';
import { Metronome } from './Metronome';
import { ActivePracticeClock,exerciseContent,formatPracticeTime,nextExercise,reviseAttempt,type WorkoutAttempt } from './played-workout';
import { samePosition,type Position } from './pitch-model';
export function PlayedWorkout({attempt,save,repeat,exit}:{attempt:WorkoutAttempt;save:(a:WorkoutAttempt)=>Promise<void>;repeat:(a:WorkoutAttempt)=>Promise<void>;exit:()=>void}){
  const transition=useRef(false);
  const current=useRef(attempt),clock=useRef(new ActivePracticeClock(attempt.elapsedMs)),foreground=useRef(AppState.currentState==='active'),mounted=useRef(true),scroll=useRef<ScrollViewInstance>(null);
  const [state,setState]=useState(attempt),[elapsed,setElapsed]=useState(attempt.elapsedMs),[working,setWorking]=useState(false),[error,setError]=useState('');
  const persist=useRef(save);persist.current=save;
  function checkpoint(patch:Parameters<typeof reviseAttempt>[1]={}){
    if(current.current.status==='completed' || transition.current)return;
    const next=reviseAttempt(current.current,{elapsedMs:clock.current.read(performance.now()),...patch},new Date().toISOString());
    current.current=next;if(mounted.current){setState(next);setElapsed(next.elapsedMs);}
    return persist.current(next).then(()=>{if(mounted.current)setError('');}).catch(()=>{if(mounted.current)setError('Practice could not save. Keep this workout open and retry.');});
  }
  function runClock(){const a=current.current,e=a.exercises[a.exerciseIndex];if(foreground.current && a.status==='in-progress' && !a.paused && !e.helpOpen)clock.current.resume(performance.now());else clock.current.pause(performance.now());}
  useEffect(()=>{
    mounted.current=true;runClock();let ticks=0;
    const tick=setInterval(()=>{if(!mounted.current)return;setElapsed(clock.current.read(performance.now()));if(++ticks%20===0)void checkpoint();},250);
    const listener=AppState.addEventListener('change',value=>{foreground.current=value==='active';runClock();void checkpoint();});
    const blur=Platform.OS==='android' ? AppState.addEventListener('blur',()=>{foreground.current=false;runClock();void checkpoint();}) : undefined;
    const focus=Platform.OS==='android' ? AppState.addEventListener('focus',()=>{foreground.current=AppState.currentState==='active';runClock();}) : undefined;
    return ()=>{mounted.current=false;clearInterval(tick);listener.remove();blur?.remove();focus?.remove();clock.current.pause(performance.now());void checkpoint();};
  },[]);
  const e=state.exercises[state.exerciseIndex],content=exerciseContent(state),completed=state.status==='completed';
  function editExercise(patch:Partial<typeof e>){const exercises=current.current.exercises.map((v,i)=>i===current.current.exerciseIndex ? {...v,...patch} : v);void checkpoint({exercises});runClock();}
  function select(p:Position){const selections=e.selections.some(v=>samePosition(p,v)) ? e.selections.filter(v=>!samePosition(p,v)) : [...e.selections.slice(-1),p];editExercise({selections,selectedString:p.string});}
  async function advance(){if(transition.current)return;transition.current=true;setWorking(true);setError('');
    const next=nextExercise(current.current,clock.current.read(performance.now()),new Date().toISOString());
    try{await persist.current(next);current.current=next;setState(next);setElapsed(next.elapsedMs);if(next.status==='completed')clock.current.pause(performance.now());else runClock();scroll.current?.scrollTo({y:0,animated:false});}
    catch{setError('Could not save this step. Your last saved exercise is kept. Please retry.');}
    finally{transition.current=false;setWorking(false);}
  }
  const enabled=foreground.current && !state.paused && !e.helpOpen && !completed;
  return <View style={s.fill}>
    <ScrollView ref={scroll} contentContainerStyle={[s.page,completed && s.dark]}>
      <Text style={[s.eyebrow,completed && s.light]}>FIND THE SAME NOTE · {completed ? 'COMPLETED PRACTICE' : `EXERCISE ${state.exerciseIndex+1} OF 5`}</Text>
      <Text style={[s.review,completed && s.light]}>CONTENT REVIEW BUILD · NOT RELEASE APPROVED</Text>
      {completed ? <>
        <Text accessibilityRole="header" style={[s.headline,s.light]}>Practice complete.</Text><Image source={require('../assets/mascot-guide.png')} style={s.mascot} resizeMode="contain" accessible={false}/>
        <View style={s.card}><Text style={s.time}>{formatPracticeTime(state.elapsedMs)}</Text><Text style={s.body}>Five exercises · {new Date(state.completedAt!).toLocaleDateString()}</Text><Text style={s.caption}>You recorded practice, not a measured score or mastery result.</Text></View>
        <Text style={[s.caption,s.light]}>Saved on this device. Played-workout history is not yet synced across devices.</Text>
      </> : <>
        <View style={s.timer}><View><Text style={s.caption}>{e.helpOpen ? 'Paused for help' : state.paused ? 'Practice timer paused' : 'Active practice · 5-minute guide'}</Text><Text accessibilityLabel={`${formatPracticeTime(elapsed)} active practice time`} style={s.time}>{formatPracticeTime(elapsed)}</Text></View><Pressable accessibilityRole="button" disabled={e.helpOpen || working} accessibilityState={{disabled:e.helpOpen || working}} accessibilityLabel={state.paused ? 'Resume practice timer' : 'Pause practice timer'} onPress={()=>{clock.current.pause(performance.now());void checkpoint({paused:!state.paused});runClock();}} style={s.secondary}><Text style={s.buttonCopy}>{state.paused ? 'Resume' : 'Pause'}</Text></Pressable></View>
        {elapsed>=300000 && <Text accessibilityLiveRegion="polite" style={s.milestone}>Five minutes in! Keep going or finish up.</Text>}
        <Text accessibilityRole="header" style={s.headline}>{content.title}</Text><Text style={s.body}>{content.instruction}</Text>
        <Text style={s.caption}>Open G · strings 4–1 · frets 0–7. Advance when you’re ready; no app answer is required.</Text>
        <View style={s.row}><Pressable accessibilityRole="button" style={s.secondary} onPress={()=>{clock.current.pause(performance.now());editExercise({helpOpen:!e.helpOpen});}}><Text style={s.buttonCopy}>{e.helpOpen ? 'Close help' : 'Show me how'}</Text></Pressable><Pressable accessibilityRole="button" style={s.secondary} onPress={()=>editExercise({exampleVisible:!e.exampleVisible})}><Text style={s.buttonCopy}>{e.exampleVisible ? 'Hide example' : 'Show example'}</Text></Pressable></View>
        {e.helpOpen && <View style={s.card}><Text style={s.title}>Same name, sometimes a different octave.</Text><Text style={s.body}>{content.help}</Text><Text style={s.caption}>Help pauses the timer and stops the click. Close it to continue from this exercise.</Text></View>}
        <NoteFretboard key={state.exerciseIndex} selections={e.selections} selectedString={e.selectedString} onStringChange={selectedString=>editExercise({selectedString})} examples={e.exampleVisible || e.helpOpen ? content.examples : []} onSelect={select} disabled={working}/>
        <Metronome subdivisions={state.subdivisions} onSubdivisionsChange={subdivisions=>{void checkpoint({subdivisions});}} bpm={state.bpm} onBpmChange={bpm=>{void checkpoint({bpm});}} enabled={enabled}/>
        {!enabled && <Text style={s.caption}>{e.helpOpen ? 'Close help to return to practice. Your previous timer pause setting is kept.' : 'The timer is paused. Resume to enable the metronome.'}</Text>}
        <Text style={s.caption}>Time saves every five seconds and when you change a step, pause, leave, or background the app.</Text>
      </>}
      {!!error && <View><Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text>{!completed && <Pressable accessibilityRole="button" style={s.secondary} onPress={()=>{void checkpoint();}}><Text style={s.buttonCopy}>Retry save</Text></Pressable>}</View>}
    </ScrollView>
    <View style={[s.footer,completed && s.dark]}>{completed && <Pressable accessibilityRole="button" onPress={exit} style={s.secondary}><Text style={s.buttonCopy}>Today</Text></Pressable>}<Pressable accessibilityRole="button" disabled={working} accessibilityState={{disabled:working}} onPress={()=>{if(completed){setWorking(true);void repeat(state).catch(()=>{setError('Could not start another workout. Please retry.');setWorking(false);});}else void advance();}} style={[s.primary,working && {opacity:.5}]}><Text style={s.primaryCopy}>{working ? 'Saving…' : completed ? 'Practice again' : state.exerciseIndex===4 ? 'Finish workout' : 'Next exercise'}</Text></Pressable></View>
  </View>;
}
const s=StyleSheet.create({fill:{flex:1},page:{padding:20,gap:14,flexGrow:1},dark:{backgroundColor:'#173C4C'},light:{color:'#F7F1E5'},eyebrow:{fontSize:11,fontWeight:'700',letterSpacing:.8,color:'#395A44'},review:{fontSize:10,color:'#7D321E'},headline:{fontFamily:'Caprasimo',fontSize:30,lineHeight:38,color:'#142F38'},body:{fontSize:16,lineHeight:24,color:'#273D42'},caption:{fontSize:12,lineHeight:19,color:'#405750'},timer:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12,padding:12,borderRadius:16,backgroundColor:'#E9E9DC'},time:{fontSize:32,fontWeight:'700',color:'#142F38',fontVariant:['tabular-nums']},row:{flexDirection:'row',gap:10,flexWrap:'wrap'},secondary:{minHeight:44,alignItems:'center',justifyContent:'center',padding:12,borderRadius:24,backgroundColor:'#E9E3D6'},buttonCopy:{fontSize:13,fontWeight:'700',color:'#142F38'},card:{padding:16,gap:10,borderRadius:16,backgroundColor:'#DFE9DA'},title:{fontSize:17,fontWeight:'700',color:'#142F38'},milestone:{fontSize:13,lineHeight:20,color:'#395A44'},footer:{padding:16,gap:10,flexDirection:'row',borderTopWidth:1,borderTopColor:'#DAD2C2'},primary:{flex:1,minHeight:52,alignItems:'center',justifyContent:'center',padding:14,borderRadius:28,backgroundColor:'#A83F22'},primaryCopy:{fontSize:16,fontWeight:'700',color:'#FFFFFF'},mascot:{width:160,height:180,alignSelf:'center'},error:{fontSize:14,lineHeight:22,color:'#7D321E'}});
