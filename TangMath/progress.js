/* Tang Math progress client. Reuses verified shared App Monitor passkey; no client database keys. */
(function(){
'use strict';
// The existing passkey-gated API now uses kk-syllabus Firestore.
const endpoint='https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor/tang/progress',codeRE=/^(?:g[0-5]l(?:00[1-9]|0[1-9]\d|1[0-2]\d|13[0-5])|g6l(?:00[1-9]|0[1-6]\d|070))$/,queueKey='tang-progress-v1.pending';
const clone=x=>structuredClone(x),id=()=>Date.now()+'-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');
function create({token,ready,status=()=>{},changed=()=>{}}){
 let current=null,tick=0,epoch=0,chain=Promise.resolve(),pending=new Map(),lastActivity=Date.now(),closed=false;
 function notify(t){status(t)}
 function cache(){try{if(pending.size)sessionStorage.setItem(queueKey,JSON.stringify([...pending.values()].slice(-20)));else sessionStorage.removeItem(queueKey)}catch{}}
 function restore(){try{const rows=JSON.parse(sessionStorage.getItem(queueKey)||'[]');if(Array.isArray(rows))for(const x of rows)if(codeRE.test(x.lesson)&&/^\d{13}-[a-f0-9]{24}$/.test(x.id))pending.set(x.id,x)}catch{}}
 async function call(suffix='',opts={}){if(!ready())throw Error('Passkey required');const r=await fetch(endpoint+suffix,{...opts,headers:{'X-App-Monitor-Session':token(),...(opts.body?{'Content-Type':'application/json'}:{})},cache:'no-store',credentials:'omit',redirect:'error',...(opts.keepalive?{}:{signal:AbortSignal.timeout(20000)})});const d=await r.json().catch(()=>({}));if(!r.ok||!d.ok)throw Error(d.error||'Cloud progress unavailable');return d}
 function time(){if(!current||!tick)return;const t=Date.now(),end=Math.min(t,lastActivity+90000);current.activeMs+=Math.max(0,Math.min(end-tick,65000));current.updatedAt=t;tick=document.hidden?0:t}
 function push(x){const v=clone(x);pending.set(v.id,v);cache();notify('Saving progress…');const e=epoch;chain=chain.catch(()=>{}).then(async()=>{if(e!==epoch||!ready()||closed)return;try{const r=await call('',{method:'POST',body:JSON.stringify(v)});if(e!==epoch)return;if(pending.get(v.id)?.updatedAt===v.updatedAt)pending.delete(v.id);cache();notify(pending.size?'Saving progress…':'Progress saved to Firestore');changed(r.summary)}catch{if(e===epoch)notify('Progress not saved to cloud · retry available')}});return chain}
 function start(lesson,source='lesson',page=0,mode='teach',activityId=null){if(!ready()||!codeRE.test(lesson))return;if(current?.lesson===lesson&&current.source===source&&(current.activityId??null)===activityId){time();current.page=page;current.mode=mode;push(current);return}if(current)finish('paused');const t=Date.now();current={id:id(),lesson,source,status:'started',startedAt:t,updatedAt:t,activeMs:0,problems:[],page,mode,activityId,reportedComplete:false};lastActivity=t;tick=document.hidden?0:t;push(current);changed(current)}
 function finish(s='paused'){if(!current)return Promise.resolve();time();current.status=s;const v=current;current=null;tick=0;changed(v);return push(v)}
 function answer(p){if(!current||current.source!=='generator'||typeof p.correct!=='boolean'||!Number.isInteger(p.ms)||p.ms<0||p.ms>86400000||!Number.isInteger(p.attempt)||p.attempt<1||p.attempt>100)return;if(current.problems.length>=300){const {lesson,source,page,mode}=current;finish('paused');start(lesson,source,page,mode)}time();current.problems.push({at:Date.now(),ms:p.ms,correct:p.correct,attempt:p.attempt});push(current)}
 function completeActivity(){if(current?.source!=='game')return Promise.resolve();activity();current.reportedComplete=true;return finish('paused')}
 function checkpoint(){if(current&&ready()){time();push(current)}}
 function retry(){if(ready()){restore();for(const v of [...pending.values()])push(v)}return chain}
 function hide(){if(!current||!ready())return;time();const v=clone(current);v.status='paused';v.updatedAt=Date.now();pending.set(v.id,v);cache();const body=JSON.stringify(v);if(body.length<60000)call('',{method:'POST',body,keepalive:true}).then(()=>{if(pending.get(v.id)?.updatedAt===v.updatedAt){pending.delete(v.id);cache()}}).catch(()=>{})}
 function lock({discard=false}={}){epoch++;current=null;tick=0;pending.clear();if(discard)try{sessionStorage.removeItem(queueKey)}catch{}}
 const activity=()=>{time();lastActivity=Date.now();if(current&&!document.hidden)tick=lastActivity};
 for(const ev of ['pointerdown','keydown','touchstart'])document.addEventListener(ev,activity,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(!current)return;time();if(document.hidden){tick=0;push(current)}else{lastActivity=Date.now();tick=lastActivity}});
 window.addEventListener('pagehide',hide,true);const interval=setInterval(()=>{if(!document.hidden)checkpoint()},60000);
 return {start,finish,answer,completeActivity,checkpoint,retry,read:()=>call(),history:c=>codeRE.test(c)?call('?lesson='+c):Promise.reject(Error('Invalid lesson')),current:()=>current,activity,lock,dispose:()=>{closed=true;clearInterval(interval);lock()}};
}
window.TangProgress={create};
})();