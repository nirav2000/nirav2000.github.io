const $=id=>document.getElementById(id), gate=$('gate'), board=$('board'), notice=$('notice'), open=$('open'), filter=$('filter'), search=$('search');
const device=window.AppDevice?.client('wedding-rsvp');
let rows=[],matches=[],generation=0,busy=false;
const labels=['Guest names','Attendance','Stay request','Dietary notes','Received'];
const keys=['all','yes','no','stay','diet'];
const titles=['Replies','Guests attending','Declined','Room requests','Dietary notes'];
function lock(text='Dashboard locked. Open again to check your device approval.'){
 generation++;rows=[];matches=[];board.hidden=true;gate.hidden=false;open.hidden=false;
 for(const id of ['list','metrics','title','date','updated','count'])$(id).replaceChildren();
 $('lock').hidden=true;filter.value='all';search.value='';notice.textContent=text;busy=false;open.disabled=false;open.textContent='Open dashboard';
}
function checkCurrent(n){if(n!==generation)throw Error('Cancelled')}
const api='https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor/';
async function get(path,token){
 const r=await fetch(api+path,{headers:{'X-App-Monitor-Session':token},cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!r.ok){
  const info=await r.json().catch(()=>null);
  const stage=/^(approval|google|firestore(-[0-9]{3})?|decode|recheck)$/.test(info?.stage)?info.stage:'service';
  throw Object.assign(Error('Access unavailable'),{status:r.status,stage});
 }
 return r.json();
}
function retrievalError(e){
 const stage=e.stage||'approval';
 const message=stage==='google'?'The server could not sign in to Google.':stage==='firestore-403'?'Firestore refused the server’s read request.':stage.startsWith('firestore')?'The server could not read wedding replies.':stage==='decode'?'The server could not process the reply data.':'The dashboard service is unavailable.';
 return message+' Your approval has been kept. Retry or report '+stage+' (HTTP '+e.status+').';
}
async function run(interactive=false,download=false){
 if(busy)return;busy=true;const n=++generation;
 open.disabled=true;$('refresh').disabled=true;$('csv').disabled=true;
 notice.textContent='Checking access…';
 try{
 const approved=interactive?await device.requireApproval():await device.check();checkCurrent(n);
 if(!approved)throw Object.assign(Error('Approval required'),{status:401});
 if(download){save();return}
 const [result,c]=await Promise.all([get('wedding-rsvp/replies',approved.token),get('private-apps/wedding-rsvp/event.json',approved.token).catch(()=>null)]);
 checkCurrent(n);
 if(!await device.check())throw Object.assign(Error('Approval expired'),{status:401});
 checkCurrent(n);
 rows=result.rows.sort((a,b)=>Date.parse(b.received)-Date.parse(a.received));
 const freq=new Map();for(const r of rows){r.key=r.names.trim().replace(/\s+/g,' ').toLowerCase();freq.set(r.key,(freq.get(r.key)||0)+1)}
 for(const r of rows)r.repeat=freq.get(r.key)>1;
 $('title').textContent=c?.event||'Wedding RSVP';$('date').textContent=c?c.date+' · RSVP by '+c.deadline:'';
 $('updated').textContent='Updated '+new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
 draw();gate.hidden=true;board.hidden=false;$('lock').hidden=false;
 }catch(e){
 if(n!==generation)return;
 lock(e.status===403||e.status===400?'Check that Wedding RSVP is registered and enabled in App Monitor.':e.status===401?'Device approval expired or revoked. Request approval again.':e.message==='Request cancelled.'?e.message:e.status>=500?retrievalError(e):'Unable to load replies. Check your connection and try again.');
 if(e.status>=500)open.textContent='Retry';
 }finally{if(n===generation)busy=false;open.disabled=false;$('refresh').disabled=false;$('csv').disabled=!matches.length}
}
const test={all:()=>true,yes:r=>r.attending,no:r=>!r.attending,stay:r=>r.stay,diet:r=>r.dietary.trim().length>0,repeat:r=>r.repeat};
const cell=(tag,t)=>{let x=document.createElement(tag);x.textContent=t;return x};
function values(r){return [r.names,r.attending?'Attending · '+r.count:'Declined',r.stay?'Requested':'—',r.dietary||'—',new Date(r.received).toLocaleString('en-GB',{timeZone:'Europe/London',dateStyle:'medium',timeStyle:'short'})]}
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
 const table=[['Names','Attending','Guests','Stay requested','Dietary notes','Received (UTC)','Repeated name'],...matches.map(r=>[r.names,r.attending,r.count,r.stay,r.dietary,new Date(r.received).toISOString(),r.repeat])];
 const a=document.createElement('a');a.download='guest-replies.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+table.map(row=>row.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('lock').onclick=()=>lock();$('refresh').onclick=()=>run();$('csv').onclick=()=>run(false,true);filter.onchange=draw;search.oninput=draw;
open.onclick=()=>run(true);
if(!device){notice.textContent='App Monitor could not load. Reload to try again.';open.disabled=true}
else if(device.token())run();
window.addEventListener('pagehide',()=>lock());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!board.hidden)lock('Dashboard hidden for privacy. Open again to resume.')});
setInterval(async()=>{if(board.hidden||busy)return;const n=generation;try{if(!await device.check())throw Error('Approval expired')}catch{if(n===generation)lock('Approval could not be verified. Reopen to continue.')}},60000);
