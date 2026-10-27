// Development-only visual harness: no account, database or cloud writes.
import { useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LessonPlayer } from './LessonPlayer';
import { lessons } from './lessons';
import { startWorkout, type Workout } from './workout';

export function DesignPreview() {
  const scroll=useRef<ScrollViewInstance>(null);
  const userId='user_visual_preview';
  const [state,setState]=useState<Workout>(() => startWorkout(userId,lessons[0],'visual-preview'));
  useEffect(() => { scroll.current?.scrollTo({y:0,animated:false}); },[state.phase,state.questionIndex]);
  return <SafeAreaView style={styles.safe}><ScrollView ref={scroll} contentContainerStyle={styles.page}>
    <View style={styles.header}><Ionicons name="arrow-back" size={23} color="#142F38" /><Image source={require('../assets/mascot-guide.png')} style={{width:38,height:42}} resizeMode="contain" accessible={false} /><Text style={styles.label}>Practice</Text></View>
    <LessonPlayer lesson={lessons[0]} state={state} userId={userId} busy={false}
      save={async value => setState(value)} finish={async () => setState(startWorkout(userId,lessons[0],'visual-preview'))} />
  </ScrollView></SafeAreaView>;
}
const styles=StyleSheet.create({safe:{flex:1,backgroundColor:'#F7F1E5'},page:{padding:20,gap:16,width:'100%',maxWidth:390,alignSelf:'center'},header:{minHeight:44,flexDirection:'row',gap:12,alignItems:'center'},label:{fontSize:15,fontWeight:'600',color:'#273D42'}});
