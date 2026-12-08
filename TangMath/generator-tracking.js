(function launcher(){
'use strict';
const $=id=>document.getElementById(id),ROOT='https://tang-generator-v311-private.nirav2000-github.workers.dev',SIZE=17004272,HASH='6c9a0f1de311aca15effc0144c0e910aaea4055e1737967a203db168571424d9';
let cloud,epoch=0,controller,originalURL,frameURL,frame,nonce='',pos;
const tracker=TangProgress.create({token:()=>cloud.resourceToken(),ready:()=>!!cloud?.isReady(),status:t=>$('track-status').textContent=t,changed:bar});
function bar(){const v=tracker.current();$('track-bar').hidden=!pos;$('track-lesson').textContent=pos?pos.code+' · '+pos.mode:'';for(const id of ['track-complete','track-difficult','track-pause'])$(id).disabled=!v;$('track-start').hidden=!!v;$('track-map').href=pos?'Topics.html?view=map&lesson='+pos.code:'Topics.html'}
function clear(t,locked=false){epoch++;controller?.abort();if(locked)tracker.lock();else if(tracker.current())tracker.finish('paused');frame=null;pos=null;nonce='';$('framehost').replaceChildren();$('framehost').hidden=true;$('intro').hidden=false;$('download').hidden=true;$('download').removeAttribute('href');if(originalURL)URL.revokeObjectURL(originalURL);if(frameURL&&frameURL!==originalURL)URL.revokeObjectURL(frameURL);originalURL=frameURL=null;$('detail').textContent=t||'Sign in with your App Monitor passkey.';bar()}
function config(code,page,mode){const m=/^g([0-5])l(00[1-9]|0[1-9]\d|1[0-2]\d|13[0-5])$/.exec(code||'');if(!m)return null;return{code,g:+m[1],n:+m[2],p:Number.isInteger(+page)&&+page>=0&&+page<100?+page:0,mode:mode==='practice'?'practice':'teach'}}
function bridge(){
 let tpInitial=true,tpPosition=null,tpQuestion=null,tpAccum=0,tpSince=0,tpLastActivity=0;
 function tpSend(type,extra={}){if(parent!==window)parent.postMessage({kind:'tang-progress-v1',nonce:tpNonce,type,...extra},'https://nirav2000.github.io')}
 function tpClockStop(){if(tpSince){tpAccum+=Math.max(0,performance.now()-tpSince);tpSince=0}}
 function tpStop(){tpClockStop();tpQuestion=null;tpPosition=null;tpSend('stop')}
 function tpSet(g,n,p,wanted,force=false){if(g<0||g>5||!Number.isInteger(g)||!Number.isInteger(n)||n<1||n>135||!['teach','practice'].includes(wanted)){tpStop();return}if(tpInitial&&!tpConfig&&!force)return;const x={code:'g'+g+'l'+String(n).padStart(3,'0'),page:p,mode:wanted};if(!tpPosition||x.code!==tpPosition.code||x.page!==tpPosition.page||x.mode!==tpPosition.mode){tpClockStop();tpQuestion=null;tpPosition=x;tpSend('position',x)}}
 function tpActivity(){if(!tpPosition&&selected&&['teach','practice'].includes(mode))tpSet(selected.grade,selected.lesson,pageIndex,mode,true);if(tpPosition&&Date.now()-tpLastActivity>=1000){tpLastActivity=Date.now();tpSend('activity')}}
 function tpPresent(q){if(tpQuestion!==q){tpQuestion=q;tpAccum=0;tpSince=document.hidden?0:performance.now()}}
 function tpAnswer(q,ok){tpActivity();if(!tpPosition||tpPosition.mode!=='practice'||tpQuestion!==q)return;const ms=Math.min(86400000,Math.round(tpAccum+(tpSince?Math.max(0,performance.now()-tpSince):0)));tpSend('answer',{...tpPosition,correct:!!ok,attempt:q.attempts,ms});if(ok){tpClockStop();tpQuestion=null}}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)tpClockStop();else if(tpQuestion)tpSince=performance.now()});
 for(const ev of ['pointerdown','keydown','touchstart'])document.addEventListener(ev,tpActivity,{passive:true});
}
function patch(html,c,secret){
 const replace=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Reviewed hook mismatch: '+a);html=html.slice(0,i)+b+html.slice(i+a.length)};
 const s=bridge.toString(),body=s.slice(s.indexOf('{')+1,s.lastIndexOf('}'));
 const fn="function loadLesson(g,n,p=0,wanted='teach'){";
 replace(fn,'const tpConfig='+JSON.stringify(c)+',tpNonce='+JSON.stringify(secret)+';\n'+body+'\n'+fn);
 replace('pageIndex=p;mode=wanted;','pageIndex=p;mode=wanted;tpSet(g,n,p,wanted);');
 for(const a of ['function loadTool(k){','function loadAlternate(a){','function legacyInfo(r){'])replace(a,a+'tpStop();');
 replace('function switchMode(m){','function switchMode(m){if(m==="custom")tpStop();');
 replace("const form=document.createElement('form'),prompt=","tpPresent(q);const form=document.createElement('form'),prompt=");
 replace('q.attempts++;feedback.textContent=','q.attempts++;tpAnswer(q,ok);feedback.textContent=');
 replace('renderList();safe(()=>loadLesson(4,14,1));',"renderList();safe(()=>{if(tpConfig){const lesson=grades[tpConfig.g]?.[tpConfig.n-1],p=lesson?.pageData?.[tpConfig.p]?tpConfig.p:0;return loadLesson(tpConfig.g,tpConfig.n,p,tpConfig.mode)}return loadLesson(4,14,1)});tpInitial=false;");
 return html;
}
window.addEventListener('message',e=>{const d=e.data;if(!frame||e.source!==frame.contentWindow||e.origin!=='null'||!cloud?.isReady()||d?.kind!=='tang-progress-v1'||d.nonce!==nonce)return;if(d.type==='position'){const x=config(d.code,d.page,d.mode);if(!x)return;pos={code:x.code,page:x.p,mode:x.mode};tracker.start(x.code,'generator',x.p,x.mode);bar()}else if(d.type==='activity')tracker.activity();else if(d.type==='stop'){tracker.finish('paused');pos=null;bar()}else if(d.type==='answer'&&pos?.code===d.code&&pos.mode==='practice'&&d.mode==='practice'&&+d.page===pos.page){if(!tracker.current())tracker.start(pos.code,'generator',pos.page,pos.mode);tracker.answer(d);bar()}});
for(const [id,status]of [['track-complete','completed'],['track-difficult','difficult'],['track-pause','paused']])$(id).onclick=()=>{tracker.finish(status);bar()};
$('track-start').onclick=()=>{if(pos)tracker.start(pos.code,'generator',pos.page,pos.mode);bar()};
$('track-retry').onclick=()=>tracker.retry();
async function load(_request,isCurrent){clear('Loading verified private generator…');const n=epoch;controller=new AbortController();const q=new URLSearchParams(location.search),requested=config(q.get('lesson'),q.get('page'),q.get('mode'));const previous=requested?Promise.resolve(null):tracker.read().catch(()=>null);tracker.retry();
try{const r=await fetch(ROOT+'/generator',{headers:{'X-App-Monitor-Session':cloud.resourceToken()},credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});if(!r.ok){await r.body?.cancel();throw Error('Private generator HTTP '+r.status)}if(r.headers.get('Content-Type')!=='application/octet-stream'||+r.headers.get('Content-Length')!==SIZE)throw Error('Unexpected generator response');const bytes=await r.arrayBuffer(),sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');if(bytes.byteLength!==SIZE||sha!==HASH)throw Error('Generator integrity check failed');const d=await previous;if(n!==epoch||!isCurrent()||!cloud.isReady())return;const last=Object.values(d?.lessons||{}).filter(v=>v.source==='generator').sort((a,b)=>b.updatedAt-a.updatedAt)[0],c=requested||(last&&config(last.lesson,last.page,last.mode))||null;originalURL=URL.createObjectURL(new Blob([bytes],{type:'text/html;charset=utf-8'}));nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');try{frameURL=URL.createObjectURL(new Blob([patch(new TextDecoder().decode(bytes),c,nonce)],{type:'text/html;charset=utf-8'}));$('track-status').textContent='Locally checked form answers are timed. Board/legacy timings are not measured.'}catch{frameURL=originalURL;nonce='';$('track-status').textContent='Timing hooks unavailable: original generator loaded without tracking.'}frame=document.createElement('iframe');frame.title='Tang Math private problem generator';frame.setAttribute('sandbox','allow-scripts allow-modals allow-forms');frame.referrerPolicy='no-referrer';frame.src=frameURL;$('framehost').replaceChildren(frame);$('framehost').hidden=false;$('intro').hidden=true;$('download').href=originalURL;$('download').hidden=false}catch(e){if(n!==epoch||!isCurrent())return;clear(e.message);throw e}}
if(!window.TangPrivateCloud){$('status').textContent='Shared authentication unavailable';$('signin').disabled=true}else cloud=TangPrivateCloud.mount({onLoad:load,onLock:()=>clear('',true),message:$('status'),signIn:$('signin'),signOut:$('signout'),reload:$('reload')});
})();
