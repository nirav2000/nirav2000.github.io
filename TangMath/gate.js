(function tangLinks(){
 'use strict';
 const allowed=new Set(['tangmath.com','www.tangmath.com','app.tangmath.com','beta.tangmath.com','cdn.tangmath.com']);
 function original(value){try{const u=new URL(value,location.href);return u.protocol==='https:'&&!u.username&&!u.password&&allowed.has(u.hostname)?u:null}catch{return null}}
 function localFor(u,explicit){if(explicit){try{const x=new URL(explicit,location.href);if(x.origin===location.origin&&x.pathname.startsWith('/TangMath/'))return x.href}catch{}}
  const q=u.searchParams,g=q.get('grade'),n=q.get('lesson'),t=q.get('teach');
  if(u.pathname==='/tool'&&q.get('mode')==='teach'&&/^[0-5]$/.test(g||'')&&/^(00[1-9]|0[1-9]\d|1[0-2]\d|13[0-5])$/.test(n||'')&&/^teach-[cpa]\d*$/.test(t||''))return 'Dynamic-Problems-v311.html?lesson=g'+g+'l'+n+'&mode=teach&teach='+encodeURIComponent(t);
  const legacy={"/rodtraining?param=cubes":"cubes","/rodtraining?param=rods":"rods","/rodtraining?param=blocks":"blocks","/rodtraining?param=discs":"discs","/rodtraining?param=joinAdd10":"join","/rodtraining?param=add10&rd=number&ru=unit":"addsub","/rodtraining?param=fr0":"fractions","/rodtraining?param=nlf2":"fractionline","/measurement?param=rect&operation=lpa":"measurement","/stalg?operation=Multiplication&num=1.1d1.0":"decimal"};
  if(u.origin==='https://tangmath.com'&&Object.hasOwn(legacy,u.pathname+u.search))return 'Legacy-Tools.html?v=1.9.9&tool='+legacy[u.pathname+u.search];
  // Preserve the original unit URL on its icon; main action opens the saved grade PDF.
  if((u.hostname==='tangmath.com'||u.hostname==='www.tangmath.com')&&u.pathname==='/newteacherguide'&&/^[0-5]$/.test(g||'')&&/^(?:[1-9]|1[0-2])$/.test(q.get('unit')||'')){
   const grade=g==='0'?'K':g;
   return 'Indexed-Files.html?v=1.7.4&file='+encodeURIComponent('Tang-Math-'+grade+'-Teacher-Guide.pdf')+'&unit='+q.get('unit')+'#tang-grade-'+grade.toLowerCase();
  }
  // Acquired puzzle pack URLs point to the private indexed archive; only the icon opens the original site.
  if((u.hostname==='tangmath.com'||u.hostname==='www.tangmath.com')&&u.pathname==='/puzzles')return 'Indexed-Files.html?v=1.9.4#rd-tang-math-puzzles-2026';
  const puzzle=/^\/2026puzzlepacks\/((?:0[1-9]|1[0-9])(?:tt[1-3][0-5]|ww1[0-6])a?\.pdf)$/i.exec(u.pathname);
  if(u.hostname==='cdn.tangmath.com'&&puzzle)return 'Indexed-Files.html?v=1.9.4&file='+encodeURIComponent(puzzle[1])+'#rd-tang-math-puzzles-2026';
  const m=/^\/wb2026\/(g([0-5])[ul][A-Za-z0-9-]+\.pdf)$/.exec(u.pathname);
  if(u.hostname==='cdn.tangmath.com'&&m&&!location.pathname.endsWith('/Indexed-Files.html'))return 'Indexed-Files.html?v=1.9.14&file='+encodeURIComponent(m[1])+'#tang-grade-'+(m[2]==='0'?'k':m[2]);
  if(!location.pathname.endsWith('/Videos.html')&&(/^\/vaplayer\/[0-5]\d_\d{3}m?$/.test(u.pathname)||u.pathname==='/videos'&&/^[A-Za-z0-9]+$/.test(q.get('v')||'')))return 'Videos.html?watch='+encodeURIComponent(u.href);
  return '';
 }
 function icon(a,label){
  a.className='tang-online-icon';a.dataset.tangOnline='1';a.target='_blank';a.rel='noopener noreferrer';a.title='Open original on Tang Math: '+label;a.setAttribute('aria-label',a.title);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','17');svg.setAttribute('height','17');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');
  const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d','M13 5h6v6M19 5l-9 9m7-1v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h5');svg.append(p);a.replaceChildren(svg);
 }
 function wrap(a,explicit){
  const u=original(a.getAttribute('href'));if(!u||a.dataset.tangOnline==='1')return a;
  const label=a.textContent.trim().replace(/\s*[↗→]\s*$/,'')||a.title||'Original resource',local=localFor(u,explicit||a.dataset.tangLocal),cls=a.className;
  const w=document.createElement('span');w.className='tang-link-pair'+(local?'':' tang-online-only');
  const main=document.createElement(local?'a':'span');main.textContent=label;if(local){main.href=local;main.className=cls||'tang-local-link';main.dataset.tangLocalPrimary='1'}else{main.className='tang-source-label';main.title='Original resource only — use the external-link icon'}
  if(a.parentNode)a.replaceWith(w);w.append(main,a);icon(a,label);return w;
 }
 function scan(node){if(node.nodeType!==1&&node.nodeType!==9)return;if(node.matches?.('a[href]:not([data-tang-online="1"])'))wrap(node);for(const a of node.querySelectorAll?.('a[href]:not([data-tang-online="1"])')||[])wrap(a)}
 const style=document.createElement('style');style.textContent='.tang-link-pair{display:inline-flex;align-items:center;gap:3px;vertical-align:middle;min-width:0;max-width:100%;flex-wrap:nowrap}.tang-link-pair>[data-tang-local-primary]{flex:1;min-width:0;overflow-wrap:anywhere}.tang-online-icon{display:inline-flex!important;align-items:center;justify-content:center;flex:0 0 34px;width:34px;min-height:36px;padding:4px!important;border:1px solid #dce4dd!important;border-radius:7px!important;color:#65736c!important;background:transparent!important;text-decoration:none!important;line-height:1!important;box-sizing:border-box;vertical-align:middle}.tang-online-icon:hover,.tang-online-icon:focus-visible{background:#eaf0eb!important;color:#20685a!important}.tang-source-label{font-size:inherit;overflow-wrap:anywhere;color:inherit}.cpaCell .tang-link-pair{width:100%}.tang-online-only .tang-source-label{color:#65736c}.tang-online-icon svg{flex:none}';document.head.append(style);
 window.TangLinks={wrap,original,localFor,scan};
 scan(document);const observer=new MutationObserver(records=>{for(const r of records){if(r.type==='attributes'){scan(r.target);continue}for(const n of r.addedNodes)scan(n)}});observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['href']});
 // A newly inserted link cannot bypass the icon policy before its observer runs.
 document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||a.dataset.tangOnline==='1'||!original(a.href))return;e.preventDefault();const w=wrap(a),primary=w.querySelector?.('[data-tang-local-primary]');if(primary){if(e.metaKey||e.ctrlKey||e.shiftKey)window.open(primary.href,'_blank','noopener,noreferrer');else location.assign(primary.href)}else w.querySelector?.('.tang-online-icon')?.focus()},true);
})();
(function gateMain(){
'use strict';
const root=document.documentElement,sessionKey='app-monitor.admin-session.v2';
let auth,epoch=0,timer,busy=false;
const el=(tag,text)=>{const x=document.createElement(tag);if(text)x.textContent=text;return x};
const box=el('section'),status=el('p','Checking existing passkey…'),login=el('button','Sign in with passkey');
box.id='tang-gate';status.setAttribute('role','status');login.disabled=true;box.append(el('h1','Tang Maths'),el('p','Unlock your private learning library with your existing App Monitor passkey.'),status,login);document.body.prepend(box);root.classList.add('tang-gate-ready');
function lock(t){epoch++;clearTimeout(timer);root.classList.remove('tang-unlocked');box.hidden=false;status.textContent=t||'Sign in to continue.';login.disabled=!auth}
function unlock(s){const t=Date.parse(s?.expiresAt);if(!['passkey','device'].includes(s?.method)||!Number.isFinite(t)||t<=Date.now())throw Error('Passkey required');box.hidden=true;root.classList.add('tang-unlocked');timer=setTimeout(()=>lock('Session expired. Sign in again.'),Math.min(t-Date.now(),2147483647))}
async function check(){if(busy||!auth)return;busy=true;const n=epoch;try{if(!auth.restoreSession())throw Error('No session');const s=await auth.validateSession();if(n===epoch){clearTimeout(timer);unlock(s)}}catch{if(n===epoch)lock()}finally{busy=false}}
login.onclick=async()=>{login.disabled=true;try{await auth.passkeyLogin();const s=await auth.validateSession();if(!['passkey','device'].includes(s?.method))throw Error('Passkey required');location.reload()}catch{lock('Sign-in unsuccessful. Try again.')}};
window.TangGate={logout:async()=>{lock('Signing out…');try{sessionStorage.removeItem('tang-progress-v1.pending');await auth?.logout()}catch{auth?.clearCached()}location.reload()}};
window.addEventListener('storage',e=>{if(e.key===sessionKey){lock('Checking session…');check()}});
window.addEventListener('pageshow',e=>{if(e.persisted){lock('Checking session…');check()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
document.addEventListener('click',e=>{if(/^(signout|cloudsignout|logout)$/i.test(e.target.closest?.('button')?.id||'')){try{sessionStorage.removeItem('tang-progress-v1.pending')}catch{}setTimeout(()=>{lock();check()},1500)}});
(async()=>{try{if(!window.AppsPasskeyAuth)await new Promise((resolve,reject)=>{const s=el('script');s.src='https://nirav2000.github.io/Apps/apps-passkey-auth.js';s.onload=resolve;s.onerror=reject;document.head.append(s)});auth=AppsPasskeyAuth.create({baseUrl:'https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor',approvalScope:'tang',approvalButton:login,sessionStoreKey:sessionKey});login.disabled=false;await check()}catch{lock('Shared authentication unavailable. Refresh this page.')}})();
})();
