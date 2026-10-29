import {useEffect,useRef,useState} from 'react';
import {AppState,Text} from 'react-native';
import {setAudioModeAsync,useAudioPlayer,useAudioPlayerStatus} from 'expo-audio';
import {banjoSamples} from './banjo-samples';
import {pianoSamples} from './piano-samples';
import {pitchAt,type Position} from './pitch-model';
// Each gesture mounts exactly one player for the instrument the student tapped.
export function LearningSound({position,instrument='banjo'}:{position:Position;instrument?:'piano'|'banjo'}){
 const label=pitchAt(position).label,player=useAudioPlayer((instrument==='piano'?pianoSamples:banjoSamples)[label],{downloadFirst:true});
 const status=useAudioPlayerStatus(player),played=useRef(false),[error,setError]=useState('');
 useEffect(()=>{let live=true;if(status.isLoaded&&!played.current){played.current=true;void setAudioModeAsync({playsInSilentMode:true,allowsRecording:false,shouldPlayInBackground:false,interruptionMode:'mixWithOthers'}).then(()=>{if(live){player.volume=instrument==='piano'?.55:.7;player.play();}}).catch(()=>{if(live)setError('Sound is unavailable. Tap a note to try again.');});}const sub=AppState.addEventListener('change',state=>{if(state!=='active'){live=false;player.pause();}});return()=>{live=false;sub.remove();};},[status.isLoaded,instrument,player]);
 return error||status.error?<Text accessibilityLiveRegion="polite" style={{color:'#7D321E',fontSize:13}}>{error||'Could not load this sound. Tap another note to retry.'}</Text>:null;
}
