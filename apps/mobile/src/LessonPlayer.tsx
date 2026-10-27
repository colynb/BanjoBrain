import { useState } from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import { Metronome } from './Metronome';
import { PracticeGuide } from './PracticeGuide';
import { Fretboard } from './Fretboard';
import { voicings, type ApprovedLesson } from './lessons';
import { answerWorkout, advanceWorkout, validateWorkout, workoutResult, type Workout } from './workout';
import type { CompletedSession } from './progress';
function Action({ title, onPress, disabled }: { title: string; onPress: () => void; disabled: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.button, disabled && { opacity:.5 }]}><Text style={styles.buttonText}>{title}</Text></Pressable>;
}
const hints: Record<string,{ title:string; learn:string; practice:string }> = {
  'read-open-g': { title:'Meet open G.', learn:'The nut acts like a fixed barre at fret zero.', practice:'Pick 4 → 3 → 2 → 1. Say D, G, B, D.' },
  'move-a-major-barre': { title:'Move the shape.', learn:'Same shape. Fret 5 is C; fret 7 is D.', practice:'Barre strings 4–1. Try fret 5, then fret 7.' },
  'use-g-c-d': { title:'Make it music.', learn:'In G major: G is I, C is IV, D is V.', practice:'Brush G → C → D → G. Play it twice, slowly.' },
};
export function LessonPlayer({ lesson, state, userId, busy, save, finish }: {
  lesson: ApprovedLesson; state: Workout; userId: string; busy: boolean;
  save: (state: Workout) => Promise<void>; finish: (session: CompletedSession) => Promise<void>;
}) {
  const [working,setWorking]=useState(false);
  const [error,setError]=useState('');
  const [showWhy,setShowWhy]=useState(false);
  const [diagramIndex,setDiagramIndex]=useState(0);
  async function act(action: () => Promise<void>) {
    if (working || busy) return;
    setWorking(true);setError('');
    try { await action(); } catch { setError('Could not save. Try again; your last saved step is kept.'); }
    finally { setWorking(false); }
  }
  try { validateWorkout(state,userId,lesson); }
  catch { return <Text style={styles.body}>This saved workout needs its original lesson version. Your progress has been kept.</Text>; }
  const disabled=busy || working;
  const next=() => act(async () => {
    await save(advanceWorkout(state,lesson,new Date().toISOString()));
    setShowWhy(false);setDiagramIndex(0);
  });
  const question=lesson.exercises[state.questionIndex];
  const answered=state.answers.length>state.questionIndex;
  const correct=answered && state.answers[state.questionIndex]===question.answerIndex;
  const diagrams=lesson.voicings.map(id => voicings.find(voicing => voicing.id===id)!);
  const hint=hints[lesson.id];
  const currentDiagram=diagrams[diagramIndex] ?? diagrams[0];
  const rootChallenge=state.phase==='quiz' && question.id==='g-root';
  const quizDiagramId=question.id.startsWith('g-') ? 'g-open' : question.id==='barre-c' ? 'c-barre-5' : ['barre-d','progression-fifth'].includes(question.id) ? 'd-barre-7' : null;
  const quizDiagram=voicings.find(voicing => voicing.id===quizDiagramId);
  const score=state.phase==='summary' ? workoutResult(state,lesson) : null;
  const total=lesson.exercises.length+2;
  const completed=state.phase==='learn' ? 0 : state.phase==='practice' ? 1 : state.phase==='summary' ? total : 2+state.questionIndex+(answered ? 1 : 0);
  function answer(index:number) { void act(() => save(answerWorkout(state,lesson,index))); }
  return <View style={styles.container}>
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Workout progress" accessibilityValue={{min:0,max:total,now:completed}} style={styles.track}>
      {Array.from({length:total},(_,index) => <View key={index} style={[styles.segment,index<completed && styles.segmentDone,index===completed && styles.segmentCurrent]} />)}
    </View>
    {state.phase!=='learn' && state.phase!=='practice' && <Text style={styles.eyebrow}>{state.phase==='quiz' ? `QUICK CHECK ${state.questionIndex+1}/${lesson.exercises.length}` : 'QUICK CHECK COMPLETE'}</Text>}
    <Text accessibilityRole="header" style={styles.headline}>{score ? `${score.correct} / ${score.total}` : state.phase==='quiz' ? rootChallenge ? 'Tap the root G.' : question.prompt : hint.title}</Text>
    {state.phase==='learn' || state.phase==='practice' ? <>
      <Text style={styles.prompt}>{state.phase==='learn' ? 'Play strings 4–1.' : hint.practice}</Text>
      <Fretboard voicing={currentDiagram} compact hideName={false} disabled={disabled} />
      {diagrams.length>1 && <View style={styles.tabs}>{diagrams.map((voicing,index) => <Pressable key={voicing.id} accessibilityRole="button" accessibilityState={{selected:index===diagramIndex}} onPress={() => setDiagramIndex(index)} style={[styles.tab,index===diagramIndex && styles.tabSelected]}><Text style={styles.tabText}>{voicing.root}</Text></Pressable>)}</View>}
      {state.phase==='practice' && <Metronome />}
      <PracticeGuide text={state.phase==='learn' ? hint.learn : 'Keep the fifth string silent. Take your time.'} />
      <Pressable accessibilityRole="button" accessibilityState={{expanded:showWhy}} onPress={() => setShowWhy(!showWhy)} style={styles.disclosure}><Text style={styles.link}>{showWhy ? 'Less detail' : 'Why?'}</Text></Pressable>
      {showWhy && <View style={styles.details}>{(state.phase==='learn' ? lesson.teaching : [lesson.practice,currentDiagram.fingering]).map(paragraph => <Text key={paragraph} style={styles.body}>{paragraph}</Text>)}</View>}
      <Action title={state.phase==='learn' ? 'Continue' : 'Ready — quiz me'} onPress={next} disabled={disabled} />
    </> : state.phase==='quiz' ? <>
      {quizDiagram && <Fretboard voicing={quizDiagram} compact hideName onStringPress={rootChallenge ? string => {
        const index=question.choices.indexOf(`String ${string}`);if(index>=0)answer(index);
      } : undefined} disabled={disabled || answered} />}
      {!rootChallenge ? <View style={styles.grid}>{question.choices.map((choice,index) => <Pressable key={choice} accessibilityRole="button" accessibilityState={{disabled:disabled || answered,selected:state.answers[state.questionIndex]===index}} disabled={disabled || answered}
        onPress={() => answer(index)} style={[styles.choice,answered && index===question.answerIndex && styles.correct,answered && index===state.answers[state.questionIndex] && !correct && styles.incorrect]}>
        <Text style={styles.choiceText}>{choice}</Text>
        {answered && index===question.answerIndex && <Text style={styles.note}>Correct</Text>}
        {answered && index===state.answers[state.questionIndex] && !correct && <Text style={styles.note}>Your answer</Text>}
      </Pressable>)}</View> : !answered && <Text style={styles.note}>Tap one of the four long strings on the fretboard.</Text>}
      {answered && <View accessibilityLiveRegion="polite" style={[styles.feedback,!correct && styles.review]}>
        <Text style={styles.prompt}>{correct ? 'You got it!' : `Answer: ${question.choices[question.answerIndex]}`}</Text>
        {(!correct || showWhy) && <Text style={styles.body}>{question.explanation}</Text>}
        {correct && <Pressable accessibilityRole="button" accessibilityState={{expanded:showWhy}} onPress={() => setShowWhy(!showWhy)} style={styles.disclosure}><Text style={styles.link}>{showWhy ? 'Hide explanation' : 'Why?'}</Text></Pressable>}
        <Action title={state.questionIndex===lesson.exercises.length-1 ? 'Finish round' : 'Next challenge'} onPress={next} disabled={disabled} />
      </View>}
    </> : <>
      <PracticeGuide text={score?.correct===score?.total ? 'All answers correct. Nicely done!' : 'A good round. Keep practicing.'} />
      <Text style={styles.body}>Quiz score only — playing isn’t graded.</Text>
      <Action title="Save & continue" onPress={() => { void act(() => finish(workoutResult(state,lesson))); }} disabled={disabled} />
    </>}
    {!!error && <Text accessibilityLiveRegion="polite" style={styles.body}>{error}</Text>}
  </View>;
}
const styles=StyleSheet.create({
  container:{gap:8},track:{flexDirection:'row',gap:8,height:12},segment:{flex:1,borderRadius:8,backgroundColor:'#CEDFE3'},segmentDone:{backgroundColor:'#395A44'},segmentCurrent:{backgroundColor:'#A83F22'},
  eyebrow:{color:'#395A44',fontSize:12,letterSpacing:1.3,fontWeight:'700'},headline:{color:'#142F38',fontFamily:'Caprasimo',fontSize:42,lineHeight:50,fontWeight:'400'},
  body:{color:'#273D42',fontSize:16,lineHeight:24},prompt:{color:'#183A3D',fontSize:20,lineHeight:27,fontWeight:'600'},note:{color:'#4E625A',fontSize:14,lineHeight:21},
  button:{minHeight:50,padding:15,borderRadius:30,backgroundColor:'#A83F22'},buttonText:{color:'#FFF',textAlign:'center',fontSize:17,fontWeight:'600'},
  grid:{flexDirection:'row',flexWrap:'wrap',gap:12},choice:{width:'47%',minHeight:70,padding:14,borderRadius:12,borderWidth:2,borderColor:'#CFC6B5',justifyContent:'center'},choiceText:{fontSize:18,color:'#183A3D',fontWeight:'600',textAlign:'center'},
  correct:{borderColor:'#395A44',backgroundColor:'#DFE9DA'},incorrect:{borderColor:'#A83F22',backgroundColor:'#F5E3D8'},feedback:{padding:16,borderRadius:12,backgroundColor:'#DFE9DA',gap:12},review:{backgroundColor:'#F5E3D8'},
  tabs:{flexDirection:'row',gap:12,justifyContent:'center'},tab:{minHeight:48,minWidth:52,padding:12,borderRadius:10,borderWidth:1,borderColor:'#7D8277',alignItems:'center'},tabSelected:{backgroundColor:'#DFE9DA',borderColor:'#395A44'},tabText:{fontSize:18,fontWeight:'600',color:'#183A3D'},
  disclosure:{minHeight:44,justifyContent:'center',alignSelf:'flex-end'},link:{fontSize:15,color:'#395A44',textDecorationLine:'underline'},details:{gap:12},
});
