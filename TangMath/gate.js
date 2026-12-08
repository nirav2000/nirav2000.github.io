(function gateMain(){
'use strict';
const root=document.documentElement,sessionKey='app-monitor.admin-session.v2';
let auth,epoch=0,timer,busy=false;
const el=(tag,text)=>{const x=document.createElement(tag);if(text)x.textContent=text;return x};
const box=el('section'),status=el('p','Checking existing passkey…'),login=el('button','Sign in with passkey');
box.id='tang-gate';status.setAttribute('role','status');login.disabled=true;box.append(el('h1','Tang Maths'),el('p','Unlock your private learning library with your existing App Monitor passkey.'),status,login);document.body.prepend(box);root.classList.add('tang-gate-ready');
function lock(t){epoch++;clearTimeout(timer);root.classList.remove('tang-unlocked');box.hidden=false;status.textContent=t||'Sign in to continue.';login.disabled=!auth}
function unlock(s){const t=Date.parse(s?.expiresAt);if(s?.method!=='passkey'||!Number.isFinite(t)||t<=Date.now())throw Error('Passkey required');box.hidden=true;root.classList.add('tang-unlocked');timer=setTimeout(()=>lock('Session expired. Sign in again.'),Math.min(t-Date.now(),2147483647))}
async function check(){if(busy||!auth)return;busy=true;const n=epoch;try{if(!auth.restoreSession())throw Error('No session');const s=await auth.validateSession();if(n===epoch){clearTimeout(timer);unlock(s)}}catch{if(n===epoch)lock()}finally{busy=false}}
login.onclick=async()=>{login.disabled=true;try{await auth.passkeyLogin();const s=await auth.validateSession();if(s?.method!=='passkey')throw Error('Passkey required');location.reload()}catch{lock('Sign-in unsuccessful. Try again.')}};
window.TangGate={logout:async()=>{lock('Signing out…');try{sessionStorage.removeItem('tang-progress-v1.pending');await auth?.logout()}catch{auth?.clearCached()}location.reload()}};
window.addEventListener('storage',e=>{if(e.key===sessionKey){lock('Checking session…');check()}});
window.addEventListener('pageshow',e=>{if(e.persisted){lock('Checking session…');check()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
document.addEventListener('click',e=>{if(/^(signout|cloudsignout|logout)$/i.test(e.target.closest?.('button')?.id||'')){try{sessionStorage.removeItem('tang-progress-v1.pending')}catch{}setTimeout(()=>{lock();check()},1500)}});
(async()=>{try{if(!window.AppsPasskeyAuth)await new Promise((resolve,reject)=>{const s=el('script');s.src='https://nirav2000.github.io/Apps/apps-passkey-auth.js';s.onload=resolve;s.onerror=reject;document.head.append(s)});auth=AppsPasskeyAuth.create({baseUrl:'https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor',sessionStoreKey:sessionKey});login.disabled=false;await check()}catch{lock('Shared authentication unavailable. Refresh this page.')}})();
})();
