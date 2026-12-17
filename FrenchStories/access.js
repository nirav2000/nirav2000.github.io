(()=>{
'use strict';
const api='https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor';
const key='app-monitor.admin-session.v2', $=x=>document.getElementById(x), bar=document.querySelector('header');
if(!window.AppsPasskeyAuth){$('status').textContent='Passkey service unavailable. Reload when online.';$('login').disabled=true;return}
const auth=AppsPasskeyAuth.create({baseUrl:api,sessionStoreKey:key});
let generation=0,frame,expiry,poll;
function hide(message){
  generation++;clearTimeout(expiry);clearInterval(poll);
  frame?.remove();frame=null;bar.hidden=true;$('gate').hidden=false;$('login').disabled=false;
  $('status').textContent=message;
}
async function open(prompt){
  hide('Checking your App Monitor session…');
  const id=generation;
  $('login').disabled=true;
  try{
    if(prompt)await auth.passkeyLogin();
    const session=await auth.validateSession();
    if(id!==generation)return;
    const remaining=Date.parse(session?.expiresAt)-Date.now();
    if(session?.method!=='passkey'||!(remaining>0))return hide('Unlock with your App Monitor passkey.');
    $('status').textContent='Loading the private snapshot…';
    let backup=false;
    const [layout,snapshot]=await Promise.all(['layout','snapshot'].map(async part=>{
      const res=await fetch(api+'/french-stories/'+part,{headers:auth.authHeaders(),cache:'no-store',redirect:'error',credentials:'omit'});
      if(!res.ok)throw Error('storage');
      if(res.headers.has('X-French-Stories-Backup'))backup=true;
      return res.text()
    }));
    if(id!==generation)return;
    const data=snapshot.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)?.[1];
    if(!data||!layout.includes('__SNAPSHOT__'))throw Error('storage');
    const payload=JSON.parse(data);
    if(!Array.isArray(payload.rows))throw Error('storage');
    frame=document.createElement('iframe');
    frame.title='Private member dashboard';
    frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');
    frame.referrerPolicy='no-referrer';
    frame.srcdoc=layout.replace('__SNAPSHOT__',()=>JSON.stringify(payload).replaceAll('<','\\u003c'));
    document.body.append(frame);
    $('info').textContent=backup?'Saved backup · refresh unavailable':'Private · App Monitor';
    bar.hidden=false;$('gate').hidden=true;
    expiry=setTimeout(()=>hide('Session expired.'),Math.min(2147483647,Math.max(0,Date.parse(session.expiresAt)-Date.now())));
    poll=setInterval(check,60000);
  }catch(e){if(id===generation)hide(e.message==='storage'?'Private snapshot unavailable. Check the latest backup and try again.':'Unable to verify your session. Try your passkey again.')}
}
async function check(){
  if(!frame)return;
  const id=generation;
  try{if((await auth.validateSession())?.method==='passkey')return}catch{}
  if(id===generation)hide('Please unlock again.')
}
$('login').onclick=()=>open(true);
$('refresh').onclick=()=>open(false);
$('lock').onclick=async()=>{hide('Dashboard locked.');await auth.logout().catch(()=>auth.clearCached())};
window.addEventListener('pagehide',()=>hide('Dashboard locked.'));
window.addEventListener('storage',e=>{if(e.key===key||!e.key)hide('App Monitor session changed.')});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
if(auth.restoreSession())open(false)
})();
