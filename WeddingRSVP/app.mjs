const $=id=>document.getElementById(id), gate=$('gate'), board=$('board'), notice=$('notice'), login=$('login'), open=$('open'), filter=$('filter'), search=$('search');
const device=window.AppDevice?.client('wedding-rsvp');
let rows=[],matches=[],generation=0,busy=false,auth,authApi,db,fire,owner,unlisten;
const labels=['Guest names','Attendance','Stay request','Dietary notes','Received'];
const keys=['all','yes','no','stay','diet'];
const titles=['Replies','Guests attending','Declined','Room requests','Dietary notes'];
function lock(text='Dashboard locked. Open again to check your device approval.'){
 generation++;unlisten?.();unlisten=null;rows=[];matches=[];board.hidden=true;gate.hidden=false;login.hidden=true;login.reset();open.hidden=false;
 for(const id of ['list','metrics','title','date','updated','count'])$(id).replaceChildren();
 $('lock').hidden=true;filter.value='all';search.value='';notice.textContent=text;busy=false;open.disabled=false;open.textContent='Open dashboard';
}
function checkCurrent(n){if(n!==generation)throw Error('Cancelled')}
async function access(interactive){
 if(interactive)await device.requireApproval();
 const approved=await device.check();
 if(!approved)throw Error('Approval required');
 const r=await fetch('https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor/private-apps/wedding-rsvp/event.json',{headers:{'X-App-Monitor-Session':approved.token},cache:'no-store',credentials:'omit',redirect:'error'});
 if(!r.ok)throw Object.assign(Error('Resource denied'),{status:r.status});
 const c=await r.json();if(c.firebase?.projectId!=='kk-syllabus'||c.collection!=='weddingReplies'||!c.owner)throw Error('Invalid settings');return c;
}
async function run(interactive=false,signIn=false,download=false){
 if(busy)return;busy=true;const n=++generation;
 open.disabled=true;$('refresh').disabled=true;$('csv').disabled=true;login.querySelector('button').disabled=true;
 notice.textContent='Checking access…';
 try{
 const c=await access(interactive);checkCurrent(n);
 if(!auth){
 const [A,B,F]=await Promise.all(['app','auth','firestore'].map(name=>import('https://www.gstatic.com/firebasejs/12.18.0/firebase-'+name+'.js')));checkCurrent(n);
 const app=A.initializeApp(c.firebase);authApi=B;fire=F;auth=B.getAuth(app);db=F.getFirestore(app);owner=c.owner;
 }
 await auth.authStateReady();checkCurrent(n);
 if(signIn){
 const email=login.elements.email.value.trim(),password=login.elements.password.value;login.reset();
 await authApi.signInWithEmailAndPassword(auth,email,password);checkCurrent(n);
 }
 if(auth.currentUser?.uid!==c.owner||c.owner!==owner){
 lock('Device approved. Sign in with the Firebase owner account to view replies.');login.hidden=false;open.hidden=true;$('lock').hidden=false;return;
 }
 if(!unlisten)unlisten=authApi.onAuthStateChanged(auth,u=>{if(u?.uid!==owner)lock('Owner session ended.')});
 if(download){save();return}
 const result=await fire.getDocsFromServer(fire.collection(db,c.collection));checkCurrent(n);
 if(!await device.check()||auth.currentUser?.uid!==owner)throw Error('Session ended');checkCurrent(n);
 rows=result.docs.map(d=>d.data()).sort((a,b)=>b.received.toMillis()-a.received.toMillis());
 const freq=new Map();for(const r of rows){r.key=r.names.trim().replace(/\s+/g,' ').toLowerCase();freq.set(r.key,(freq.get(r.key)||0)+1)}
 for(const r of rows)r.repeat=freq.get(r.key)>1;
 $('title').textContent=c.event;$('date').textContent=c.date+' · RSVP by '+c.deadline;
 $('updated').textContent='Updated '+new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
 draw();gate.hidden=true;board.hidden=false;$('lock').hidden=false;login.reset();
 }catch(e){
 if(n!==generation)return;
 if(e.code?.startsWith('auth/')){lock('Could not sign in. Check your owner email and password and try again.');login.hidden=false;open.hidden=true;$('lock').hidden=false}
 else lock(e.code==='permission-denied'?'Firestore denied access. Check your owner account.':e.status===404||e.status===403||e.status===400?'Check that Wedding RSVP is registered and enabled in App Monitor.':e.status===401?'Device approval expired or revoked. Request approval again.':e.message==='Request cancelled.'?e.message:'Unable to load replies. Check your connection and App Monitor approval, then try again.');
 }finally{if(n===generation)busy=false;open.disabled=false;login.querySelector('button').disabled=false;$('refresh').disabled=false;$('csv').disabled=!matches.length}
}
const test={all:()=>true,yes:r=>r.attending,no:r=>!r.attending,stay:r=>r.stay,diet:r=>r.dietary.trim().length>0,repeat:r=>r.repeat};
const cell=(tag,t)=>{let x=document.createElement(tag);x.textContent=t;return x};
function values(r){return [r.names,r.attending?'Attending · '+r.count:'Declined',r.stay?'Requested':'—',r.dietary||'—',r.received.toDate().toLocaleString('en-GB',{timeZone:'Europe/London',dateStyle:'medium',timeStyle:'short'})]}
function draw(){
 const metrics=$('metrics');metrics.replaceChildren();
 keys.forEach((k,i)=>{let button=cell('button',titles[i]);button.append(cell('b',k==='yes'?rows.reduce((s,r)=>s+r.count,0):rows.filter(test[k]).length));button.setAttribute('aria-pressed',String(filter.value===k));button.onclick=()=>{filter.value=k;draw()};metrics.append(button)});
 const term=search.value.trim().toLowerCase();
 matches=rows.filter(r=>test[filter.value](r)&&(r.names+' '+r.dietary).toLowerCase().includes(term));
 $('count').textContent='Showing '+matches.length+' of '+rows.length+' replies';$('csv').disabled=!matches.length;
 const list=$('list');list.replaceChildren();
 if(!matches.length){const p=cell('p',rows.length?'No matching replies. Try a different search or filter.':'No replies yet. Select Refresh to check again.');p.className='empty';list.append(p);return}
 function row(vals,r){const box=document.createElement('div');box.className=r?'row':'row head';vals.forEach((v,i)=>{let x=cell('span',v);x.dataset.label=labels[i];if(i===0&&r?.repeat){const b=cell('small','Repeated name');b.className='flag';x.append(b)}box.append(x)});list.append(box)}
 row(labels);matches.forEach(r=>row(values(r),r));
}
function save(){
 const quote=v=>{let s=String(v);if(/^[\s\uFEFF]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 const table=[['Names','Attending','Guests','Stay requested','Dietary notes','Received (UTC)','Repeated name'],...matches.map(r=>[r.names,r.attending,r.count,r.stay,r.dietary,r.received.toDate().toISOString(),r.repeat])];
 const a=document.createElement('a');a.download='guest-replies.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+table.map(row=>row.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('lock').onclick=()=>lock();$('refresh').onclick=()=>run();$('csv').onclick=()=>run(false,false,true);filter.onchange=draw;search.oninput=draw;login.onsubmit=e=>{e.preventDefault();run(false,true)};
open.onclick=()=>run(true);
if(!device){notice.textContent='App Monitor could not load. Reload to try again.';open.disabled=true}
else if(device.token())run();
window.addEventListener('pagehide',()=>lock());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!board.hidden)lock('Dashboard hidden for privacy. Open again to resume.')});
setInterval(async()=>{if(board.hidden||busy)return;const n=generation;try{await access(false)}catch{if(n===generation)lock('Approval could not be verified. Reopen to continue.')}},60000);
