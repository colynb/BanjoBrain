import { Platform } from 'react-native';
import { Asset } from 'expo-asset';
import { AudioContext, AudioManager, type AudioBufferSourceNode } from 'react-native-audio-api';
import { beatSeconds, clickBar, countTimes, countVariant, metronomePosition } from './metronome-timing';
const clips={
  normal:[require('../assets/audio/metronome/count-1.wav'),require('../assets/audio/metronome/count-2.wav'),require('../assets/audio/metronome/count-3.wav'),require('../assets/audio/metronome/count-4.wav')],
  fast:[require('../assets/audio/metronome/count-1-fast.wav'),require('../assets/audio/metronome/count-2-fast.wav'),require('../assets/audio/metronome/count-3-fast.wav'),require('../assets/audio/metronome/count-4-fast.wav')],
};
export class MetronomeEngine {
  private context=new AudioContext();
  private nodes:AudioBufferSourceNode[]=[];
  private stopped=false;
  private startTime=Infinity;
  private subscriptions:{remove:()=>void}[]=[];
  constructor(private bpm:number,private interrupted:()=>void,private subdivisions=true) { beatSeconds(bpm); }
  async start() {
    // Resume immediately on the user's Start action (also important on web).
    const resume=this.context.resume();
    if(Platform.OS!=='web') {
      AudioManager.setAudioSessionOptions({iosCategory:'playback',iosOptions:['mixWithOthers']});
      await AudioManager.setAudioSessionActivity(true);
      if(this.stopped)return;
      AudioManager.observeAudioInterruptions(true);
      this.subscriptions.push(AudioManager.addSystemEventListener('interruption',event=>{if(event.type==='began')this.interrupted();}));
      this.subscriptions.push(AudioManager.addSystemEventListener('routeChange',event=>{if(event.reason==='OldDeviceUnavailable')this.interrupted();}));
    }
    await resume;
    if(this.stopped)return;
    const counts=await Promise.all(clips[countVariant(this.bpm)].map(async source=>{
      const asset=await Asset.fromModule(source).downloadAsync();
      return this.context.decodeAudioData(asset.localUri ?? asset.uri);
    }));
    if(this.stopped)return;
    if(counts.some(buffer=>buffer.duration>beatSeconds(this.bpm)))throw new Error('Count-in does not fit tempo');
    this.startTime=this.context.currentTime+.15;
    const times=countTimes(this.bpm,this.startTime);
    for(const cue of times.counts) {
      const buffer=counts[cue.word-1];
      const node=this.context.createBufferSource();node.buffer=buffer;
      node.connect(this.context.destination);this.nodes.push(node);node.start(cue.time);
    }
    const bar=clickBar(this.bpm,this.context.sampleRate,this.subdivisions);
    const buffer=this.context.createBuffer(1,bar.samples.length,this.context.sampleRate);
    buffer.copyToChannel(bar.samples,0);
    const loop=this.context.createBufferSource();loop.buffer=buffer;loop.loop=true;
    loop.connect(this.context.destination);this.nodes.push(loop);loop.start(times.clickStart);
  }
  position() {
    return metronomePosition(this.bpm,this.context.currentTime-this.startTime);
  }

  stop() {
    if(this.stopped)return;
    this.stopped=true;
    for(const sub of this.subscriptions)sub.remove();
    for(const node of this.nodes){try{node.stop();node.disconnect();}catch{/* Already finished. */}}
    this.nodes=[];
    void this.context.close().catch(()=>{});
  }
}
