(()=>{
'use strict';
const api='https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor';
const key='app-monitor.admin-session.v2', $=x=>document.getElementById(x), bar=document.querySelector('header');
if(!window.AppsPasskeyAuth){$('status').textContent='Passkey service unavailable. Reload when online.';$('login').disabled=true;return}
const auth=AppsPasskeyAuth.create({baseUrl:api,sessionStoreKey:key});
let approval;
import('/Apps/device-client.js').then(()=>{
 approval=AppDevice.client('frenchstories-dashboard');
 approval.button($('login'),()=>open(false));
 if(approval.token())open(false)
}).catch(()=>{});
let generation=0,frame,frameURL,expiry,poll,loading;
let view=/(?:^|[?&])view=updates(?:&|$)/.test(location.search||'')?'update':'overview';
function syncTabs(){
  $('overview').setAttribute('aria-pressed',String(view==='overview'));
  $('updates').setAttribute('aria-pressed',String(view==='update'));
}
function selectView(next){
  if(view===next&&!bar.hidden)return;
  view=next;syncTabs();
  const url=new URL(location.href);
  if(next==='update')url.searchParams.set('view','updates');else url.searchParams.delete('view');
  history.replaceState(null,'',url);
  open(false)
}
function releaseFrameURL(){if(frameURL){URL.revokeObjectURL(frameURL);frameURL=null}}
function hide(message,retry=false){
  generation++;clearTimeout(expiry);clearInterval(poll);loading?.abort();
  frame?.remove();frame=null;releaseFrameURL();bar.hidden=true;$('gate').hidden=false;$('login').disabled=false;
  $('retry').hidden=!retry;$('retry').disabled=false;$('status').textContent=message;
}
async function request(path,signal){
  const r=await fetch(api+path,{headers:approval?.token()?{'X-App-Monitor-Session':approval.token()}:auth.authHeaders(),cache:'no-store',redirect:'error',credentials:'omit',signal});
  if(r.status===401||r.status===403)throw Error('session');
  if(!r.ok){
    const reason=(await r.text()).trim();
    throw Error(/^repository-(credential|\d{3})$|^(snapshot|update)-(size|format|index)$/.test(reason)?reason:'HTTP '+r.status)
  }
  return r
}
async function session(signal){
  if(approval?.token())return approval.check();
  const s=await (await request('/auth/session',signal)).json();
  if(s.method!=='passkey'||!(Date.parse(s.expiresAt)>Date.now()))throw Error('session');
  return s
}
function render(layout,snapshot,signal){
  // Large portrait-rich exports are unsuitable for iframe.srcdoc on WebKit.
  // Use a document Blob, keeping the frame opaque and sandboxed. No network
  // requests, cross-frame data messages or persistent browser cache are needed.
  const marker='<script type="application/json" id="data">';
  const start=snapshot.indexOf(marker),payloadStart=start+marker.length;
  const end=snapshot.indexOf('</script>',payloadStart);
  if(start<0||end<0||end===payloadStart)throw Error('snapshot-format');
  const placeholder=marker+'__SNAPSHOT__';
  const fallback=!layout?.includes(placeholder);
  const selected=fallback?snapshot:layout;
  const split=fallback?payloadStart:selected.indexOf(placeholder)+marker.length;
  const after=fallback?end:split+'__SNAPSHOT__'.length;
  // The exporter already escapes '<' in JSON. Never parse all the portraits
  // in the parent as well as in the child.
  let payload=snapshot.slice(payloadStart,end);
  if(payload.includes('<'))payload=payload.replaceAll('<','\\u003c');
  const tail=selected.slice(after),close=tail.lastIndexOf('</html>');
  const nonce=crypto.randomUUID();
  const ready='<script>parent.postMessage({type:document.querySelector("#results .person") || document.getElementById("count")?.textContent ? "fs-ready" : "fs-render-error",nonce:'+JSON.stringify(nonce)+'},'+JSON.stringify(location.origin)+')</script>';
  const parts=[selected.slice(0,split),payload,close<0?tail:tail.slice(0,close),ready,close<0?'':tail.slice(close)];
  const currentFrame=frame=document.createElement('iframe');
  currentFrame.title='Private member dashboard';
  currentFrame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');
  currentFrame.referrerPolicy='no-referrer';
  // Keep a real layout viewport during initialisation, without obscuring the gate.
  currentFrame.style.cssText='position:fixed;inset:0;width:100%;height:100%;opacity:0;pointer-events:none';
  currentFrame.setAttribute('aria-hidden','true');currentFrame.tabIndex=-1;
  return new Promise((resolve,reject)=>{
    function stop(){window.removeEventListener('message',receive);signal.removeEventListener('abort',cancel)}
    function cancel(){stop();reject(Error('timeout'))}
    function receive(e){
      if(e.source!==currentFrame.contentWindow||e.origin!=='null'||e.data?.nonce!==nonce||
        !['fs-ready','fs-render-error'].includes(e.data?.type))return;
      stop();
      if(e.data.type==='fs-ready')resolve(fallback);else reject(Error('render'))
    }
    if(signal.aborted)return reject(Error('timeout'));
    signal.addEventListener('abort',cancel,{once:true});
    window.addEventListener('message',receive);
    try{
      frameURL=URL.createObjectURL(new Blob(parts,{type:'text/html;charset=utf-8'}));
      currentFrame.src=frameURL;
      document.body.append(currentFrame);
    }catch(e){stop();releaseFrameURL();reject(e)}
  })
}
// The differential is a small, self-contained static document. It does not
// need to execute scripts or open network connections, unlike the dashboard.
function renderUpdate(html,signal){
  if(!html.startsWith('<!doctype html>')||!html.slice(0,2048).includes('<title>French Stories · Community update</title>'))throw Error('update-format');
  const currentFrame=frame=document.createElement('iframe');
  currentFrame.title='Private community update';
  currentFrame.setAttribute('sandbox','');
  currentFrame.referrerPolicy='no-referrer';
  currentFrame.style.cssText='position:fixed;inset:0;width:100%;height:100%;opacity:0;pointer-events:none';
  currentFrame.setAttribute('aria-hidden','true');currentFrame.tabIndex=-1;
  return new Promise((resolve,reject)=>{
    function stop(){currentFrame.onload=null;currentFrame.onerror=null;signal.removeEventListener('abort',cancel)}
    function cancel(){stop();reject(Error('timeout'))}
    if(signal.aborted)return reject(Error('timeout'));
    signal.addEventListener('abort',cancel,{once:true});
    currentFrame.onload=()=>{stop();resolve(false)};
    currentFrame.onerror=()=>{stop();reject(Error('render'))};
    try{
      frameURL=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
      currentFrame.src=frameURL;
      document.body.append(currentFrame);
    }catch(e){stop();releaseFrameURL();reject(e)}
  })
}
async function open(prompt){
  hide(prompt?'Waiting for your passkey…':'Checking your App Monitor session…');
  const id=generation;
  $('login').disabled=true;
  const controller=loading=new AbortController(),signal=controller.signal;
  let stage='sign-in',timer;
  try{
    if(prompt){approval?.clear();await auth.passkeyLogin()}
    if(id!==generation)return;
    stage='session check';
    $('status').textContent='Confirming your App Monitor session…';
    const deadline=ms=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(),ms)};
    deadline(45000);
    const s=await session(signal);
    if(id!==generation)return;
    const isUpdate=view==='update';
    stage=isUpdate?'community update download':'snapshot download';
    deadline(120000);
    $('status').textContent=isUpdate?'Signed in. Loading the latest community update…':'Signed in. Loading your private dashboard…';
    let backup=false;
    async function load(part){
      const res=await request('/french-stories/'+part,signal);
      if(res.headers.has('X-French-Stories-Backup'))backup=true;
      return res.text()
    }
    let fallback=false;
    if(isUpdate){
      const report=await load('update');
      if(id!==generation)return;
      stage='community update display';
      deadline(30000);
      fallback=await renderUpdate(report,signal);
    }else{
      const [layout,snapshot]=await Promise.all([load('layout').catch(e=>{if(e.message==='session')throw e;return null}),load('snapshot')]);
      if(id!==generation)return;
      stage='dashboard display';
      deadline(90000);
      $('status').textContent='Signed in. Preparing member records…';
      fallback=await render(layout,snapshot,signal);
    }
    if(id!==generation)return;
    releaseFrameURL();
    $('info').textContent=fallback?'Saved dashboard · refresh to update':backup?'Saved backup · refresh unavailable':'Private · App Monitor';
    if(!(Date.parse(s.expiresAt)>Date.now()))throw Error('session');
    frame.removeAttribute('style');frame.removeAttribute('aria-hidden');frame.removeAttribute('tabindex');
    bar.hidden=false;$('gate').hidden=true;
    expiry=setTimeout(()=>hide('Session expired.'),Math.min(2147483647,Math.max(0,Date.parse(s.expiresAt)-Date.now())));
    poll=setInterval(check,60000)
  }catch(e){
    if(id!==generation)return;
    if(e.message==='session')return hide('Unlock with your App Monitor passkey.');
    if(stage==='sign-in')return hide(e.name==='NotAllowedError'?'Passkey request cancelled or timed out.':'Passkey sign-in failed. Try again or open App Monitor.');
    const code=signal.aborted?'timeout':/^(repository-(credential|\d{3})|(snapshot|update)-(size|format|index)|HTTP \d{3}|render)$/.test(e.message)?e.message:'connection or data error';
    hide((stage==='session check'?'':'Signed in. ')+'Could not complete '+stage+' ('+code+'). Retry without signing in again.',true)
  }finally{clearTimeout(timer)}
}
async function check(){
  if(!frame||bar.hidden)return;
  const id=generation;
  try{await session(AbortSignal.timeout(15000))}
  catch{if(id===generation)hide('Please unlock again.')}
}
syncTabs();
$('overview').onclick=()=>selectView('overview');
$('updates').onclick=()=>selectView('update');
$('login').onclick=()=>open(true);
$('refresh').onclick=$('retry').onclick=()=>open(false);
$('lock').onclick=async()=>{hide('Dashboard locked.');if(approval?.token())approval.clear();else await auth.logout().catch(()=>auth.clearCached())};
window.addEventListener('pagehide',()=>hide('Dashboard locked.'));
window.addEventListener('storage',e=>{
  if(e.key!==key&&e.key!==null)return;
  if(!e.newValue)return hide('App Monitor session ended.');
  try{if(JSON.parse(e.newValue).token===auth.session.token)return}catch{}
  if(auth.restoreSession())open(false);else hide('App Monitor session changed.')
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
if(auth.restoreSession())open(false)
})();
