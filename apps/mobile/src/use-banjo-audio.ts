import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import type { Voicing } from './lessons';
import { banjoSamples } from './banjo-samples';
import { chordNotes } from './banjo-notes';
let audioMode: Promise<void> | undefined;
function prepareAudio() {
  audioMode ??= setAudioModeAsync({ playsInSilentMode:true, allowsRecording:false,
    shouldPlayInBackground:false, interruptionMode:'mixWithOthers' }).catch(error => { audioMode=undefined; throw error; });
  return audioMode;
}
export function useBanjoAudio(voicing: Voicing) {
  const notes=chordNotes(voicing);
  // Fixed four hooks/voices: repeated pitches still sound as separate strings.
  const p4=useAudioPlayer(banjoSamples[notes[0]],{downloadFirst:true});
  const p3=useAudioPlayer(banjoSamples[notes[1]],{downloadFirst:true});
  const p2=useAudioPlayer(banjoSamples[notes[2]],{downloadFirst:true});
  const p1=useAudioPlayer(banjoSamples[notes[3]],{downloadFirst:true});
  const s4=useAudioPlayerStatus(p4),s3=useAudioPlayerStatus(p3),s2=useAudioPlayerStatus(p2),s1=useAudioPlayerStatus(p1);
  const players=[p4,p3,p2,p1],statuses=[s4,s3,s2,s1];
  const [message,setMessage]=useState('');
  const generation=useRef(0);
  useEffect(() => { generation.current++;setMessage(''); return () => { generation.current++; }; },[voicing.id]);
  useEffect(() => {
    const listener=AppState.addEventListener('change',state => {
      if(state!=='active') { generation.current++; for(const player of [p4,p3,p2,p1])player.pause(); }
    });
    return () => listener.remove();
  },[p4,p3,p2,p1]);
  async function play(string?:number) {
    const ticket=++generation.current;
    const indices=string===undefined ? [0,1,2,3] : [4-string];
    if(indices.some(index => index<0 || index>3))return;
    if(indices.some(index => statuses[index].error)) { setMessage('Sound could not load. Reopen this workout to retry.');return; }
    if(indices.some(index => !statuses[index].isLoaded)) {setMessage('Sounds are loading. Tap again in a moment.');return;}
    try {
      await prepareAudio();
      if(ticket!==generation.current)return;
      for(const player of players) player.pause();
      await Promise.all(indices.map(index => players[index].seekTo(0)));
      if(ticket!==generation.current)return;
      for(const index of indices) {players[index].volume=string===undefined ? .25 : .7;players[index].play();}
      setMessage('');
    } catch { if(ticket===generation.current)setMessage('Could not play sound. Please try again.'); }
  }
  // useAudioPlayer disposes its player on unmount; the generation guard cancels
  // delayed commands when a chord/screen changes or the app backgrounds.
  return { playString:(string:number) => {void play(string);}, playChord:() => {void play();}, message };
}
