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
let generation=0,frame,expiry,poll,loading;
function hide(message,retry=false){
  generation++;clearTimeout(expiry);clearInterval(poll);loading?.abort();
  frame?.remove();frame=null;bar.hidden=true;$('gate').hidden=false;$('login').disabled=false;
  $('retry').hidden=!retry;$('retry').disabled=false;$('status').textContent=message;
}
async function request(path,signal){
  const r=await fetch(api+path,{headers:approval?.token()?{'X-App-Monitor-Session':approval.token()}:auth.authHeaders(),cache:'no-store',redirect:'error',credentials:'omit',signal});
  if(r.status===401||r.status===403)throw Error('session');
  if(!r.ok){
    const reason=(await r.text()).trim();
    throw Error(/^repository-(credential|\d{3})$|^snapshot-(size|format|index)$/.test(reason)?reason:'HTTP '+r.status)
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
  // Avoid asking WebKit to match a regular expression across a multi-megabyte HTML document.
  const marker='<script type="application/json" id="data">',start=snapshot.indexOf(marker);
  const end=snapshot.indexOf('</script>',start+marker.length);
  if(start<0||end<0)throw Error('snapshot-format');
  const data=snapshot.slice(start+marker.length,end);
  if(!Array.isArray(JSON.parse(data).rows))throw Error('snapshot-format');
  const fallback=!layout?.includes('__SNAPSHOT__');
  if(fallback)layout=snapshot.slice(0,start+marker.length)+'__SNAPSHOT__'+snapshot.slice(end);
  const ready='<script>parent.postMessage(document.querySelector("#results .person") || document.getElementById("count")?.textContent ? "fs-ready" : "fs-render-error","https://nirav2000.github.io")</script>';
  frame=document.createElement('iframe');
  frame.title='Private member dashboard';
  frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');
  frame.referrerPolicy='no-referrer';
  // Keep a real layout viewport while the sandbox initialises (including WebKit).
  frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;visibility:hidden;pointer-events:none';
  frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
  return new Promise((resolve,reject)=>{
    function stop(){window.removeEventListener('message',receive);signal.removeEventListener('abort',cancel)}
    function cancel(){stop();reject(Error('timeout'))}
    function receive(e){
      if(e.source!==frame?.contentWindow||e.origin!=='null'||!['fs-ready','fs-render-error'].includes(e.data))return;
      stop();
      if(e.data==='fs-ready')resolve(fallback);else reject(Error('render'))
    }
    signal.addEventListener('abort',cancel,{once:true});
    window.addEventListener('message',receive);
    const html=layout.replace('__SNAPSHOT__',()=>data.replaceAll('<','\\u003c'));
    const endOfPage=html.lastIndexOf('</html>');
    frame.srcdoc=endOfPage<0?html+ready:html.slice(0,endOfPage)+ready+html.slice(endOfPage);
    document.body.append(frame)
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
    stage='snapshot download';
    deadline(120000);
    $('status').textContent='Signed in. Loading your private dashboard…';
    let backup=false;
    async function load(part){
      const res=await request('/french-stories/'+part,signal);
      if(res.headers.has('X-French-Stories-Backup'))backup=true;
      return res.text()
    }
    const [layout,snapshot]=await Promise.all([load('layout').catch(e=>{if(e.message==='session')throw e;return null}),load('snapshot')]);
    if(id!==generation)return;
    stage='dashboard display';
    deadline(90000);
    $('status').textContent='Signed in. Preparing member records…';
    const fallback=await render(layout,snapshot,signal);
    if(id!==generation)return;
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
    const code=signal.aborted?'timeout':/^(repository-(credential|\d{3})|snapshot-(size|format|index)|HTTP \d{3}|render)$/.test(e.message)?e.message:'connection or data error';
    hide((stage==='session check'?'':'Signed in. ')+'Could not complete '+stage+' ('+code+'). Retry without signing in again.',true)
  }finally{clearTimeout(timer)}
}
async function check(){
  if(!frame||bar.hidden)return;
  const id=generation;
  try{await session(AbortSignal.timeout(15000))}
  catch{if(id===generation)hide('Please unlock again.')}
}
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
