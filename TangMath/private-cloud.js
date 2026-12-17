// Shared Tang Math passkey client. All cloud requests use the existing App Monitor session.
(function(){
'use strict';
const API='https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor',SESSION='app-monitor.admin-session.v2';
function mount({onLoad,onLock,message,signIn,signOut,reload,allowOffline=()=>false}){
 const auth=window.AppsPasskeyAuth?.create({baseUrl:API,approvalScope:'tang',approvalButton:null,sessionStoreKey:SESSION});
 let version=0,ready=false,expiry=0,timer=null,loading=false;
 const msg=t=>message.textContent=t;
 function locked(t){
  version++;ready=false;loading=false;expiry=0;clearTimeout(timer);
  signIn.hidden=false;signIn.disabled=false;signOut.hidden=true;reload.hidden=true;
  onLock();msg(t);
 }
 function assertSession(){if(!ready||Date.now()>=expiry){locked('Passkey session expired. Sign in again.');throw Error('Passkey authentication required');}}
 async function request(path,opts={}){
  assertSession();
  if(!/^(curriculum|videos|images(?:\/g[0-5]l\d{3}\.png)?|files(?:\/Tang-Math-[A-Za-z0-9-]+\.(?:pdf|zip))?)$/.test(path))throw Error('Invalid private route');
  const before=version;
  const r=await fetch(API+'/tang/'+path,{...opts,headers:{...auth.authHeaders(),...(opts.headers||{})},credentials:'omit',cache:'no-store',redirect:'error',signal:opts.signal||AbortSignal.timeout(180000)});
  if(before!==version)throw Error('Session changed');
  if(r.status===401||r.status===403){auth.clearCached();locked('Passkey session is no longer authorised. Sign in again.');throw Error('Passkey authentication required');}
  if(!r.ok){const d=await r.json().catch(()=>null);const err=Error(d?.error||('Private service unavailable (HTTP '+r.status+')'));err.status=r.status;throw err;}
  return r;
 }
 async function load(){
  if(loading||!ready)return;
  loading=true;reload.disabled=true;
  const before=version;
  msg('Loading securely from private storage…');
  try{
   await onLoad(request,()=>before===version&&ready);
   if(before===version&&ready)msg('Connected securely · App Monitor passkey');
  }catch(e){if(before===version&&ready)msg('Private data needs attention: '+e.message);}
  finally{if(before===version){loading=false;reload.disabled=false;}}
 }
 async function unlock(session){
  if(!['passkey','device'].includes(session?.method))throw Error('A verified administrator passkey is required');
  const expires=Date.parse(session.expiresAt);
  if(!Number.isFinite(expires)||expires<=Date.now())throw Error('Session expired');
  version++;ready=true;expiry=expires;clearTimeout(timer);
  timer=setTimeout(()=>locked('Passkey session expired. Sign in again.'),Math.min(expires-Date.now(),2147483647));
  signIn.hidden=true;signOut.hidden=false;reload.hidden=false;reload.disabled=false;
  await load();
 }
 async function restore(){
  if(!auth){locked('Shared authentication could not load. Refresh the page.');return;}
  if(!auth.restoreSession()){locked('Sign in with your existing App Monitor passkey.');return;}
  signIn.disabled=true;msg('Checking existing passkey session…');
  try{const s=await auth.validateSession();await unlock(s);}
  catch{locked('Sign in with your existing App Monitor passkey.');}
  finally{signIn.disabled=false;}
 }
 signIn.onclick=async()=>{
  if(!auth||!window.PublicKeyCredential){msg('Passkey authentication is unavailable in this browser.');return;}
  signIn.disabled=true;msg('Approve your App Monitor passkey…');
  try{await auth.passkeyLogin();await unlock(await auth.validateSession());}
  catch(e){locked(e.name==='NotAllowedError'?'Passkey sign-in cancelled.':'Could not sign in: '+e.message);}
  finally{signIn.disabled=false;}
 };
 signOut.onclick=async()=>{locked('Signing out…');try{await auth?.logout()}catch{auth?.clearCached()}locked('Signed out. Private data cleared from this page.');};
 reload.onclick=load;
 window.addEventListener('storage',e=>{if(e.key===SESSION){locked('Shared session changed. Checking sign-in…');restore();}});
 document.addEventListener('visibilitychange',async()=>{if(document.visibilityState==='visible'&&ready){const before=version;try{assertSession();if(navigator.onLine===false&&allowOffline())return;const s=await auth.validateSession();if(before!==version)return;if(!['passkey','device'].includes(s?.method))locked('Passkey session expired. Sign in again.');}catch{if(before===version)locked('Could not verify the passkey session. Sign in again.');}}});
 window.addEventListener('pagehide',()=>{version++;ready=false;clearTimeout(timer);onLock('navigation');});
 window.addEventListener('pageshow',e=>{if(e.persisted)restore();});
 locked('Checking existing passkey session…');restore();
 return {request,resourceToken:()=>{assertSession();return auth.authHeaders()['X-App-Monitor-Session'];},isReady:()=>ready&&Date.now()<expiry};
}
window.TangPrivateCloud={mount};
})();
