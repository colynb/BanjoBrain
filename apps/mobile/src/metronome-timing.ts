export const MIN_BPM=40, MAX_BPM=160;
export function beatSeconds(bpm:number) {
  if (!Number.isInteger(bpm) || bpm<MIN_BPM || bpm>MAX_BPM) throw new Error('Tempo must be 40–160 BPM');
  return 60/bpm;
}
export function countVariant(bpm:number) { beatSeconds(bpm); return bpm>90 ? 'fast' : 'normal'; }
// Bluegrass BPM counts half-note foot taps: two pulses (four quarter-note slots) per bar.
// A PCM loop runs entirely on the audio clock; no JS timer triggers beats.
export function clickBar(bpm:number,sampleRate:number,subdivisions=true) {
  const beat=beatSeconds(bpm);
  if (!Number.isInteger(sampleRate) || sampleRate<8000 || sampleRate>96000) throw new Error('Unsupported sample rate');
  const frames=Math.round(2*beat*sampleRate);
  const samples=new Float32Array(frames);
  const slots=subdivisions ? [0,1,2,3] : [0,2];
  const onsets=slots.map(slot=>Math.round(slot*frames/4));
  for(const [index,start] of onsets.entries()) {
    const slot=slots[index],offbeat=slot%2===1;
    const amplitude=offbeat ? .16 : .4;
    const frequency=slot===0 ? 1500 : offbeat ? 1000 : 1200;
    for(let i=0;i<Math.round(.025*sampleRate) && start+i<frames;i++) {
      samples[start+i]=amplitude*Math.sin(2*Math.PI*frequency*i/sampleRate)*Math.exp(-i/(sampleRate*.005));
    }
  }
  return {samples,onsets,seconds:frames/sampleRate};
}
export const COUNT_OFF_SLOTS=16; // Quarter-note slots, not BPM pulses.
// Four bars of 4/4: 1 * * * | 2 * * * | 1 * 2 * | 3 * 4 *.
export const COUNT_OFF_WORDS:readonly {slot:number;word:number}[]=[
  {slot:0,word:1},{slot:4,word:2},{slot:8,word:1},
  {slot:10,word:2},{slot:12,word:3},{slot:14,word:4},
];
export function countTimes(bpm:number,start:number) {
  const slotSeconds=beatSeconds(bpm)/2;
  return {counts:COUNT_OFF_WORDS.map(cue=>({...cue,time:start+cue.slot*slotSeconds})),
    clickStart:start,playStart:start+COUNT_OFF_SLOTS*slotSeconds};
}
export function metronomePosition(bpm:number,elapsed:number) {
  const slotSeconds=beatSeconds(bpm)/2;
  if(elapsed<0)return {phase:'ready',beat:0,bar:0,subdivision:0};
  const index=Math.floor(elapsed/slotSeconds);
  return {phase:index<COUNT_OFF_SLOTS ? 'count-in' : 'playing',beat:Math.floor((index%4)/2)+1,subdivision:index%2,
    bar:index<COUNT_OFF_SLOTS ? Math.floor(index/4)+1 : Math.floor((index-COUNT_OFF_SLOTS)/4)+1};
}
