import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beatSeconds,clickBar,countTimes,countVariant,metronomePosition } from './metronome-timing.ts';

test('four isolated words fit every supported tempo without overlapping',()=>{
  for(let bpm=40;bpm<=160;bpm++){
    for(let word=1;word<=4;word++){
      const bytes=readFileSync(new URL(`../assets/audio/metronome/count-${word}${countVariant(bpm)==='fast' ? '-fast' : ''}.wav`,import.meta.url));
      // FFmpeg emits metadata chunks: locate the PCM data rather than assuming a 44-byte header.
      let offset=12,dataBytes=0,sampleRate=0,bytesPerSecond=0;
      while(offset+8<=bytes.length){const tag=bytes.toString('ascii',offset,offset+4),size=bytes.readUInt32LE(offset+4);if(tag==='fmt '){sampleRate=bytes.readUInt32LE(offset+12);bytesPerSecond=bytes.readUInt32LE(offset+16);}if(tag==='data')dataBytes=size;offset+=8+size+(size%2);}
      assert.equal(sampleRate,22050);assert.ok(dataBytes>0);assert.ok(dataBytes/bytesPerSecond<beatSeconds(bpm),`word ${word} overlaps at ${bpm}`);
    }
  }
});
test('clicks stay on the bluegrass audio grid at all tempos, independent of JS timers',()=>{
  for(let bpm=40;bpm<=160;bpm++){
    const rate=44100,bar=clickBar(bpm,rate),beat=beatSeconds(bpm);
    assert.ok(Math.abs(bar.seconds-2*beat)<=.5/rate+1e-12);
    bar.onsets.forEach((offset,index)=>{
      assert.ok(Math.abs(offset-index*beat*rate/2)<=1);
      assert.ok(bar.samples.slice(offset,offset+100).some(value=>Math.abs(value)>.1));
    });
    assert.ok(bar.samples.every(value=>Number.isFinite(value) && Math.abs(value)<=.4));
    assert.equal(bar.samples.at(-1),0);
  }
});
test('four-bar count-off matches the exact requested spoken pattern at every tempo',()=>{
  for(let bpm=40;bpm<=160;bpm++){
    const start=12.5,{counts,clickStart,playStart}=countTimes(bpm,start),beat=beatSeconds(bpm);
    assert.deepEqual(counts.map(({word,slot})=>[word,slot]),[[1,0],[2,4],[1,8],[2,10],[3,12],[4,14]]);
    for(const cue of counts)assert.ok(Math.abs(cue.time-start-cue.slot*beat/2)<1e-10);
    assert.equal(clickStart,start); // Click every beat, including the unspoken stars.
    assert.ok(Math.abs(playStart-start-8*beat)<1e-10);
    assert.ok(Math.abs(playStart-counts[5].time-beat)<1e-10);
  }
  for(const bad of [0,39,161,60.5,NaN,Infinity])assert.throws(()=>clickBar(bad,44100));
});
test('display remains in count-off for all four bars and enters play on the next downbeat',()=>{
  const bpm=60;
  assert.deepEqual(metronomePosition(bpm,-.1),{phase:'ready',bar:0,beat:0,subdivision:0});
  for(let index=0;index<16;index++){
    const position=metronomePosition(bpm,index/2+.001);
    assert.equal(position.phase,'count-in');assert.equal(position.bar,Math.floor(index/4)+1);assert.equal(position.beat,Math.floor((index%4)/2)+1);assert.equal(position.subdivision,index%2);
  }
  assert.deepEqual(metronomePosition(bpm,8),{phase:'playing',bar:1,beat:1,subdivision:0});
});

test('60 bluegrass BPM gives a two-second bar; optional offbeats do not change its tempo',()=>{
  const rate=44100,withOffbeats=clickBar(60,rate,true),mainOnly=clickBar(60,rate,false);
  assert.equal(withOffbeats.seconds,2);assert.equal(mainOnly.seconds,2);
  assert.deepEqual(withOffbeats.onsets,[0,22050,44100,66150]);
  assert.deepEqual(mainOnly.onsets,[0,44100]);
  assert.ok(withOffbeats.samples.slice(22050,22150).every(value=>Math.abs(value)<=.16));
  assert.ok(mainOnly.samples.slice(22050,22150).every(value=>value===0));
  assert.deepEqual(mainOnly.samples.slice(0,100),withOffbeats.samples.slice(0,100));
  assert.deepEqual(mainOnly.samples.slice(44100,44200),withOffbeats.samples.slice(44100,44200));
  const times=countTimes(60,0);
  assert.deepEqual(times.counts.map(cue=>cue.time),[0,2,4,5,6,7]);
  assert.equal(times.playStart,8);
});
