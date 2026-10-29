import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {stringPages,stringKeys,pianoLayout,rangeForFret,majorRoots,majorTones,majorScales,chordDegree,chordLocations,pitchClass} from './learn-model.ts';
import {pitchAt} from './pitch-model.ts';
test('each piano starts at its actual open string, spans exactly one octave and maps reversibly to fret 0–12',()=>{
 for(const s of stringPages){const keys=stringKeys(s.string);assert.equal(keys.length,13);assert.equal(keys[0].label,s.open);assert.equal(keys[12].midi-keys[0].midi,12);assert.equal(keys[12].name,keys[0].name);for(const [f,k]of keys.entries()){assert.equal(k.position.fret,f);assert.equal(pitchAt(k.position).midi,k.midi);assert.equal(k.midi,keys[0].midi+f);assert.equal(k.black,k.name.includes('#'));}}
});
test('keyboard puts five black keys between the correct white keys with no E/F or B/C gap',()=>{
 for(const s of stringPages){const keys=pianoLayout(s.string);assert.equal(keys.filter(k=>k.black).length,5);for(const k of keys){assert.ok(k.left>=0&&k.left+k.width<=1.00001);if(k.black){const previous=keys.find(p=>p.midi===k.midi-1)!,next=keys.find(p=>p.midi===k.midi+1)!;assert.equal(previous.black,false);assert.equal(next.black,false);assert.ok(k.left>previous.left&&k.left<next.left);}}}
});
test('range follows physical fret, switching at 8 and stopping at 12',()=>{for(let f=0;f<=12;f++)assert.equal(rangeForFret(f),f<=7?0:1);for(const f of [-1,13,1.5])assert.throws(()=>rangeForFret(f));});
test('major triads use scale degrees 1,3,5 and chromatic offsets 0,4,7',()=>{
 assert.deepEqual(majorRoots.slice(0,3),['G','C','D']);assert.deepEqual(majorTones('A'),['A','C#','E']);assert.deepEqual(majorTones('G'),['G','B','D']);
 for(const root of majorRoots){const base=pitchClass(root),tones=majorTones(root);assert.deepEqual(tones.map(n=>(pitchClass(n)-base+12)%12),[0,4,7]);assert.deepEqual(majorScales[root].map(n=>(pitchClass(n)-base+12)%12),[0,2,4,5,7,9,11]);for(const part of [0,1]as const){const positions=chordLocations(root,part);assert.ok(positions.length>0);for(const p of positions){assert.notEqual(p.string,5);assert.equal(rangeForFret(p.fret),part);assert.ok([1,3,5].includes(chordDegree(root,p)!));assert.ok(tones.includes(pitchAt(p).name));}}}
});
test('every linked piano and banjo pitch has a pinned asset with the same MIDI label',()=>{
 for(const instrument of ['piano','banjo']){const base=new URL(`../assets/audio/${instrument}/`,import.meta.url),manifest=JSON.parse(readFileSync(new URL('manifest.json',base),'utf8'));for(const s of stringPages)for(const key of stringKeys(s.string)){const sample=manifest.samples.find((x:{note:string})=>x.note===key.label);assert.ok(sample,`${instrument} ${key.label}`);assert.equal(createHash('sha256').update(readFileSync(new URL(sample.file,base))).digest('hex'),sample.sha256);}}
});

test('major-scale journey reinforces all seven intervals and both half-step locations',async()=>{
 const {majorStepPattern,majorScaleFrets,gMajorSteps}=await import('./learn-model.ts');
 assert.deepEqual(majorStepPattern,[2,2,1,2,2,2,1]);
 assert.deepEqual(majorScaleFrets,[0,2,4,5,7,9,11,12]);
 assert.deepEqual(gMajorSteps.filter(s=>s.word==='Half').map(s=>[s.fromName,s.toName]),[['B','C'],['F#','G']]);
 assert.deepEqual(gMajorSteps.map(s=>s.to-s.from),[2,2,1,2,2,2,1]);
 assert.deepEqual(gMajorSteps.map(s=>s.toName),['A','B','C','D','E','F#','G']);
});
