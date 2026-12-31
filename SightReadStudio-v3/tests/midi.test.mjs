import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMidi} from '../midi.mjs';
test('synthetic Web MIDI decodes pitch, velocity, note release and sustain pedal; filters wrong device',async()=>{
 const oldWindow=globalThis.window,oldNavigator=globalThis.navigator,oldLocal=globalThis.localStorage;
 let one={id:'A',name:'Yamaha',state:'connected'},two={id:'B',name:'Casio',state:'connected'},access={inputs:new Map([['A',one],['B',two]])};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{requestMIDIAccess:async o=>{assert.equal(o.sysex,false);return access}}});
 globalThis.window={addEventListener(){}};
 globalThis.localStorage={getItem:()=>null,setItem(){}};
 try{let events=[];let midi=createMidi(e=>events.push(e),()=>{});await midi.connect();assert.ok(midi.status().connected);one.onmidimessage({data:[0x90,60,95],timeStamp:10});one.onmidimessage({data:[0x90,60,0],timeStamp:40});one.onmidimessage({data:[0xb0,64,127],timeStamp:50});two.onmidimessage({data:[0x90,70,90],timeStamp:60});assert.deepEqual(events.map(e=>e.type),['on','off','pedal']);assert.equal(events[0].midi,60);assert.equal(events[0].velocity,95);assert.equal(events[2].value,127);midi.select('B');two.onmidimessage({data:[0x90,72,71],timeStamp:70});assert.equal(events.at(-1).midi,72)}finally{globalThis.window=oldWindow;Object.defineProperty(globalThis,'navigator',{configurable:true,value:oldNavigator});globalThis.localStorage=oldLocal}
});
