/* Web MIDI + the existing native companion's message protocol. No microphone. */
export function createMidi(onEvent,onStatus){
 let access=null,inputs=[],selected='',last='',error='',native=!!window.webkit?.messageHandlers?.sightread,mode=native?'native':navigator.requestMIDIAccess?'web':'unsupported',connected=false;
 try{selected=localStorage.getItem('sightread-v3-midi')||''}catch{}
 const status=()=>({inputs:[...inputs],selected,last,error,mode,connected});const notify=()=>onStatus(status());
 function post(message){try{window.webkit?.messageHandlers?.sightread?.postMessage(message)}catch(e){error=e.message;notify()}}
 function receive(bytes,time=performance.now(),sourceId=selected){if(selected&&sourceId!==selected)return;const [a,b,c]=bytes,cmd=a&0xf0;if(!Number.isFinite(b)||!Number.isFinite(c))return;if(cmd===0x90&&c>0){last=b;onEvent({type:'on',midi:b,velocity:c,time,source:'midi'})}else if(cmd===0x80||cmd===0x90&&c===0){onEvent({type:'off',midi:b,velocity:0,time,source:'midi'})}else if(cmd===0xb0&&b===64){onEvent({type:'pedal',value:c,time,source:'midi'})}notify()}
 function choose(id){selected=id||'';const s=inputs.find(i=>i.id===selected);connected=!!s&&s.state==='connected';try{localStorage.setItem('sightread-v3-midi',selected)}catch{}if(native)post({type:'select',id:selected});notify()}
 function pick(){if(!inputs.some(i=>i.id===selected&&i.state==='connected'))selected=(inputs.find(i=>i.state==='connected'&&/YAMAHA|CASIO|CLP|CDP/i.test(i.name))||inputs.find(i=>i.state==='connected'))?.id||'';connected=!!selected;notify();}
 function refresh(){inputs=[...access.inputs.values()].map(i=>({id:i.id,name:i.name||'MIDI keyboard',state:i.state}));pick();for(const device of access.inputs.values())device.onmidimessage=e=>receive(e.data,Number.isFinite(e.timeStamp)?e.timeStamp:performance.now(),device.id);}
 function nativeReceive(m){if(m?.type==='sources'){inputs=(m.sources||[]).map(i=>({id:String(i.id),name:String(i.name||'MIDI source'),state:i.state}));if(m.selected)selected=m.selected;pick();if(selected)post({type:'select',id:selected})}else if(m?.type==='midi')receive(m.bytes,performance.now(),String(m.sourceId||''));else if(m?.type==='error'){error=String(m.message);notify()}}
 window.addEventListener('sightread-native-message',e=>nativeReceive(e.detail));window.SightReadMidi={receiveNative:nativeReceive};
 async function connect(){error='';try{if(native){post({type:'list'});return status()}if(mode==='unsupported')throw Error('MIDI is unavailable in this browser. Use Chromium on Mac or a compatible native iPad bridge.');access=await navigator.requestMIDIAccess({sysex:false});access.onstatechange=refresh;refresh()}catch(e){error=e.message;notify()}return status()}
 if(native)setTimeout(connect,150);
 return {status,connect,select:choose,pair:()=>post({type:'pairBluetooth'}),receive};
}
