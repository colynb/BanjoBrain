export type BanjoString = 1 | 2 | 3 | 4 | 5;
export type Position = { string: BanjoString; fret: number };
export const tuning = {
  1: { midi: 62, startFret: 0 }, 2: { midi: 59, startFret: 0 },
  3: { midi: 55, startFret: 0 }, 4: { midi: 50, startFret: 0 },
  5: { midi: 67, startFret: 5 },
} as const;
export const noteNames = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'] as const;
export type NoteName = typeof noteNames[number];
export function pitchAt({string,fret}:Position) {
  const open=tuning[string];
  if(!open || !Number.isInteger(fret) || fret<open.startFret || fret>22) throw new Error('Position is outside this string');
  const midi=open.midi+fret-open.startFret;
  return {midi,name:noteNames[midi%12],octave:Math.floor(midi/12)-1,label:`${noteNames[midi%12]}${Math.floor(midi/12)-1}`};
}
export function positionsFor(name:NoteName,maxFret=7):Position[] {
  if(!noteNames.includes(name) || !Number.isInteger(maxFret) || maxFret<0 || maxFret>22)throw new Error('Invalid note range');
  return ([1,2,3,4] as const).flatMap(string=>Array.from({length:maxFret+1},(_,fret)=>({string,fret}))).filter(p=>pitchAt(p).name===name);
}
export function samePosition(a:Position,b:Position){return a.string===b.string && a.fret===b.fret;}
export function playablePosition(p:Position){return !!p && [1,2,3,4].includes(p.string) && Number.isInteger(p.fret) && p.fret>=0 && p.fret<=7;}

export function fretWireFraction(fret:number,maxFret=7){if(!Number.isInteger(fret) || !Number.isInteger(maxFret) || maxFret<1 || fret<0 || fret>maxFret)throw new Error('Invalid fret geometry');return (1-2**(-fret/12))/(1-2**(-maxFret/12));}
