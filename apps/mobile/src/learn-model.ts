import {pitchAt,noteNames,type Position,type NoteName} from './pitch-model.ts';
export type LongString=1|2|3|4;
export const stringPages=[{string:1,name:'First string',open:'D4'},{string:2,name:'Second string',open:'B3'},{string:3,name:'Third string',open:'G3'},{string:4,name:'Fourth string',open:'D3'}] as const;
export function stringKeys(string:LongString){return Array.from({length:13},(_,fret)=>{const position={string,fret};const pitch=pitchAt(position);return {position,...pitch,black:pitch.name.includes('#')};});}
export function rangeForFret(fret:number):0|1 {if(!Number.isInteger(fret)||fret<0||fret>12)throw new Error('Outside learning range');return fret<=7?0:1;}
export const majorRoots=['G','C','D','A','B','E','F'] as const;
export type MajorRoot=typeof majorRoots[number];
// Spelled explicitly: scale-degree labels must not be confused with chromatic fret counts.
export const majorScales:Record<MajorRoot,readonly NoteName[]>={G:['G','A','B','C','D','E','F#'],C:['C','D','E','F','G','A','B'],D:['D','E','F#','G','A','B','C#'],A:['A','B','C#','D','E','F#','G#'],B:['B','C#','D#','E','F#','G#','A#'],E:['E','F#','G#','A','B','C#','D#'],F:['F','G','A','A#','C','D','E']};
export function majorTones(root:MajorRoot){const scale=majorScales[root];return [scale[0],scale[2],scale[4]] as const;}
export function chordDegree(root:MajorRoot,p:Position){const index=majorTones(root).indexOf(pitchAt(p).name);return index<0?null:([1,3,5] as const)[index];}
export function chordLocations(root:MajorRoot,part:0|1){return ([1,2,3,4] as const).flatMap(string=>Array.from({length:part===0?8:5},(_,i)=>({string,fret:i+(part===0?0:8)}))).filter(p=>chordDegree(root,p)!==null);}
export function pitchClass(name:NoteName){return noteNames.indexOf(name);}
export function pianoLayout(string:LongString){const keys=stringKeys(string),whiteCount=keys.filter(k=>!k.black).length;return keys.map(k=>{const before=keys.filter(x=>!x.black&&x.midi<k.midi).length;return {...k,left:(k.black?before-.31:before)/whiteCount,width:(k.black?.62:1)/whiteCount};});}
// Seven intervals connect eight notes, including the octave return to the root.
export const majorStepPattern=[2,2,1,2,2,2,1] as const;
export const majorScaleFrets=majorStepPattern.reduce<number[]>((frets,step)=>[...frets,frets[frets.length-1]+step],[0]);
export const gMajorSteps=majorStepPattern.map((frets,i)=>({from:majorScaleFrets[i],to:majorScaleFrets[i+1],frets,word:frets===2?'Whole':'Half',fromName:pitchAt({string:3,fret:majorScaleFrets[i]}).name,toName:pitchAt({string:3,fret:majorScaleFrets[i+1]}).name}));
