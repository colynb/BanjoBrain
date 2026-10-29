import {test} from 'node:test';
import assert from 'node:assert/strict';
import {continuousBoardWidth,fretWireX,revealFretOffset} from './fretboard-layout.ts';
test('continuous neck preserves shrinking fret distances and comfortable targets through fret 12',()=>{assert.equal(fretWireX(0),50);assert.equal(fretWireX(12),continuousBoardWidth-12);let previous=Infinity;for(let f=1;f<=12;f++){const span=fretWireX(f)-fretWireX(f-1);assert.ok(span>=44);assert.ok(span<previous);previous=span;}assert.ok(fretWireX(5)>50&&fretWireX(5)<fretWireX(6));});
test('scroll reveal keeps visible notes still and clamps both ends',()=>{assert.equal(revealFretOffset(100,350,0),0);assert.equal(revealFretOffset(27,350,400),0);const last=revealFretOffset(870,350,0);assert.equal(last,550);assert.equal(revealFretOffset(870,350,last),last);assert.equal(revealFretOffset(400,0,10),10);});
