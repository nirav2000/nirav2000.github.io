// The existing kk-syllabus Firebase project is the owner identity authority.
// Race documents are private and separate from family-learning data. Audio bytes never enter Firestore.
export const OWNER_UID='2AJSfYdtg5URWHv7HCzpNMmKIlg2';
const APP='lets-get-sailing';
const config={apiKey:'AIzaSyDrreK9rhsoOpIYNr4QeNZ7CsXgQiMPW0E',authDomain:'kk-syllabus.firebaseapp.com',projectId:'kk-syllabus',storageBucket:'kk-syllabus.firebasestorage.app',messagingSenderId:'821660665663',appId:'1:821660665663:web:c708860329bb97dc24758a'};
const LONG=['incident','cause','notes','success'];
const SHORT=['date','startTime','venue','raceName','boatClass','sailNumber','role','partner','direction','windSource','resultStatus','resultSource','rule','protest','objective','objectiveResult','nextGoal','criterion','rigTension','mastRake','kicker','cunningham','outhaul','jibSetting','centreboard','setupNotes','startTiming','startSpeed','startAir'];
const NUM=['wind','gust','fleet','firstMark','finish','corrected','correctedFleet','capsizes','placesLost'];
const RATING_NAMES=['Start','Upwind speed','Downwind speed','Tactics','Mark roundings','Boat handling','Crew communication','Rules application'];
const CONDITIONS=['Steady','Gusty','Shifty','Light patches','Choppy','Rain / cold'];
const MISTAKES=['No issues','Late start','Early start / OCS','Slow at gun','Dirty air / boxed in','Wrong end','Missed wind shift','Overstood layline','Excessive heel','Poor sail trim','Slow tack / gybe','Wide mark rounding','Rules uncertainty','Communication','Capsize','Equipment issue','Other'];
const ratingValues=['','Poor','OK','Good','N/A'];
const uuid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
const iso=()=>new Date().toISOString();
export const entryVersion=r=>r?(r._localVersion||r.updatedAt||''):null;
const revision=r=>Number.isInteger(r?._cloudRev)?r._cloudRev:0;
export const dirty=r=>r._dirty===true||!Number.isInteger(r._cloudRev);
export function audioMetadata(r){
  const result=new Map();
  for(const a of r.remoteAudios||[]){if(typeof a?.id==='string')result.set(a.id,a)}
  (r.audios||[]).forEach((a,i)=>{const id=a.id||`${r.id}-audio-${i}`;result.set(id,{id,name:String(a.name||'Voice note').slice(0,180),createdAt:String(a.createdAt||'').slice(0,30),durationSec:Number.isFinite(a.durationSec)?a.durationSec:null,bytes:a.blob?.size||0,mime:String(a.blob?.type||'').slice(0,100),storage:'device'})});
  return [...result.values()].map(a=>({id:String(a.id).slice(0,160),name:String(a.name||'Voice note').slice(0,180),createdAt:String(a.createdAt||'').slice(0,30),durationSec:Number.isFinite(a.durationSec)?a.durationSec:null,bytes:Number.isFinite(a.bytes)?Math.max(0,a.bytes):0,mime:String(a.mime||'').slice(0,100),storage:'device'}));
}
const choose=(v,allowed)=>Array.isArray(v)?[...new Set(v.filter(x=>allowed.includes(x)))]:[];
const bounded=(v,n,k)=>{const s=typeof v==='string'?v:'';if(s.length>n)throw Error(`${k} is too long for cloud sync; the full local record is retained.`);return s};
export function cloudPayload(r){
  if(r._deleted)return null;
  const d={};for(const k of [...SHORT,...LONG])d[k]=bounded(r[k],LONG.includes(k)?4000:['venue','raceName','boatClass','sailNumber'].includes(k)?250:25000,k);
  for(const k of NUM)d[k]=r[k]==null||r[k]===''?null:Number(r[k]);
  for(const k of NUM)if(d[k]!==null&&!Number.isFinite(d[k]))throw Error(`Invalid ${k}`);
  const enums={role:['','Helm','Crew','Solo'],direction:['','N','NE','E','SE','S','SW','W','NW','Variable'],windSource:['','On-water estimate','Station observation','Model estimate'],resultStatus:['','Finished','DNF','DNS','OCS','RET','DSQ','Other'],resultSource:['','My estimate','Official published result'],objectiveResult:['','Yes','Partly','No','Not tested'],startTiming:['','Early','On time','Late','Unknown'],startSpeed:['','Moving well','Slow / stopped','Unknown'],startAir:['','Clear air','Dirty air / boxed in','Unknown']};
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d.date))throw Error('Race date is missing or invalid');
  if(d.startTime&&!/^\d{2}:\d{2}$/.test(d.startTime))throw Error('Race start time is invalid');
  for(const [k,values] of Object.entries(enums))if(!values.includes(d[k]))throw Error('Invalid '+k+'; edit the local race');
  for(const k of NUM){const v=d[k],rank=['fleet','firstMark','finish','corrected','correctedFleet'].includes(k),max=({wind:150,gust:180,capsizes:99})[k]??999;if(v!==null&&(v<(rank?1:0)||v>max||(!['wind','gust'].includes(k)&&!Number.isInteger(v))))throw Error('Invalid '+k+'; edit the local race')}
  for(const [k,f] of [['firstMark','fleet'],['finish','fleet'],['corrected','correctedFleet']])if(d[k]!==null&&d[f]!==null&&d[k]>d[f])throw Error(k+' exceeds fleet size; edit the local race');
  d.conditions=choose(r.conditions,CONDITIONS);d.mistakes=choose(r.mistakes,MISTAKES);if(d.mistakes.length>1)d.mistakes=d.mistakes.filter(x=>x!=="No issues");
  d.ratings=Object.fromEntries(RATING_NAMES.map(k=>[k,ratingValues.includes(r.ratings?.[k])?r.ratings[k]:'']));
  d.recordCreatedAt=bounded(r.createdAt||r.updatedAt||iso(),30,'Created at');d.recordUpdatedAt=bounded(r.updatedAt||iso(),30,'Updated at');
  d.audioManifest=bounded(JSON.stringify(audioMetadata(r)),25000,'Audio catalogue');d.weatherMeta=bounded(JSON.stringify(r.weatherMeta||null),2000,'Weather source');
  return d;
}
function parsed(s,fallback){try{return JSON.parse(s)}catch{return fallback}}
export function fromRemote(remote,local){
  if(remote.deleted)return {id:remote.id,_deleted:true,_cloudRev:remote.revision,_localVersion:remote.clientVersion,_dirty:false,updatedAt:remote.updatedAt?.toDate?.().toISOString()||iso()};
  const body=remote.data||{}, manifest=parsed(body.audioManifest,[]);const metadata=Array.isArray(manifest)?manifest.filter(x=>x&&typeof x.id==='string'):[];
  const audioIds=new Set(metadata.map(x=>x.id));const audios=(local?.audios||[]).map((a,i)=>({...a,id:a.id||`${remote.id}-audio-${i}`})).filter(a=>audioIds.has(a.id));const localIds=new Set(audios.map(a=>a.id));
  const r={...body,id:remote.id,createdAt:body.recordCreatedAt,updatedAt:body.recordUpdatedAt,weatherMeta:parsed(body.weatherMeta,null),audios,remoteAudios:metadata.filter(a=>!localIds.has(a.id)),schema:1,_cloudRev:remote.revision,_localVersion:remote.clientVersion,_dirty:false};
  delete r.audioManifest;delete r.recordCreatedAt;delete r.recordUpdatedAt;return r;
}
export function conflictCopy(local,makeId=uuid){const id=makeId();return {...local,id,raceName:(String(local.raceName||'Race')+' (sync conflict copy)').slice(0,250),_cloudRev:0,_localVersion:makeId(),_dirty:true,createdAt:iso(),updatedAt:iso()}}
export function pushDecision(local,remote){
  if(remote&&remote.clientVersion===entryVersion(local))return 'already';
  if((remote?.revision||0)!==revision(local))return 'conflict';
  return 'write';
}
// All device read/write callbacks are supplied by the local diary. The transport never handles audio blobs.
export function makeSyncEngine({readAll,mutate,transport,onStatus=()=>{},onChanged=()=>{}}){
  let running=null,again=false,againPull=false;
  async function execute(pull){
    let uploads=0,downloads=0,conflicts=0,skipped=0;const failures=[];const entries=await readAll();
    
    for(const local of entries.filter(dirty)){
      try{const sent=entryVersion(local);const result=await transport.push(local,cloudPayload(local));
      if(result.kind==='conflict'){
        if(!result.remote)throw Error("Cloud record is missing; local data was retained for review.");
        let copied=false;
        await mutate(local.id,current=>{if(!current||entryVersion(current)!==sent)return [];
          copied=true;const canonical=fromRemote(result.remote,current);return current._deleted?[canonical]:[canonical,conflictCopy(current)]});
        if(copied){conflicts++;again=true}else skipped++;
      }else{
        await mutate(local.id,current=>{if(!current)return [];if(entryVersion(current)===sent)return [{...current,_cloudRev:result.revision,_dirty:false}];
          // A newer local edit made during upload is still dirty, but now builds on the successful remote revision.
          if(revision(current)===revision(local))return [{...current,_cloudRev:result.revision,_dirty:true}];return []});uploads+=result.kind==='write'?1:0;
      }}catch(err){failures.push({phase:'upload',label:local.date||local.id,reason:err.code||err.message||'offline'});}
    }
    if(pull)try{const remoteRecords=await transport.pull();for(const remote of remoteRecords){let applied=false;await mutate(remote.id,current=>{if(current&&(dirty(current)||revision(current)>=remote.revision))return [];applied=true;return [fromRemote(remote,current)]});if(applied)downloads++}}catch(err){failures.push({phase:'download',reason:err.code||err.message||'offline'})}
    if(skipped)again=true;
    await onChanged();
    return {uploads,downloads,conflicts,failures};
  }
  async function sync(pull=true){
    if(running){again=true;againPull||=pull;return running}
    running=(async()=>{let total={uploads:0,downloads:0,conflicts:0};let failures=[];let requestPull=pull;let loops=0;try{onStatus('Syncing race details…');do{again=false;againPull=false;const n=await execute(requestPull);for(const k of Object.keys(total))total[k]+=n[k];failures=n.failures;requestPull=againPull;loops++}while(again&&loops<3);if(failures.length){const detail=failures.map(f=>f.phase+(f.label?' '+f.label:'')+': '+f.reason).join('; ');const message=`Cloud sync incomplete · ${total.uploads} uploaded, ${total.downloads} downloaded. ${detail}. Pending records remain on this device.`;onStatus(message);const err=Error(message);err.reported=true;throw err}onStatus(`Synced · ${total.uploads} uploaded, ${total.downloads} downloaded${total.conflicts?`, ${total.conflicts} conflict(s) preserved`:''} · audio stays on device`);return total}catch(err){await onChanged();if(!err.reported)onStatus('Cloud sync pending: '+(err.code||err.message||'offline')+'. Check local save status.');throw err}finally{running=null}})();return running;
  }
  return {sync};
}
const CDN='https://www.gstatic.com/firebasejs/12.18.0/';
let connection=null,connecting=null,account=null;
const monitor=(op,n,label)=>{try{window.FirebaseUsageMonitor?.[op]?.(n,label,APP,'kk-syllabus','(default)')}catch{}};
export async function connectFirebase(){
 if(connection)return connection;if(connecting)return connecting;
 connecting=(async()=>{
  const [appSdk,authSdk,fs,shared]=await Promise.all([import(CDN+'firebase-app.js'),import(CDN+'firebase-auth.js'),import(CDN+'firebase-firestore.js'),import('https://nirav2000.github.io/Apps/auth/v1/index.js')]);
  const currentDefault=appSdk.getApps().find(x=>x.name==='[DEFAULT]');
  const apps=[currentDefault?.options.projectId==='kk-syllabus'?currentDefault:(!currentDefault?appSdk.initializeApp(config):null),appSdk.getApps().find(x=>x.name==='next-learning')||appSdk.initializeApp(config,'next-learning'),appSdk.getApps().find(x=>x.name==='lets-get-sailing')||appSdk.initializeApp(config,'lets-get-sailing')].filter(Boolean);
  const candidates=await Promise.all(apps.map(async app=>{const auth=authSdk.getAuth(app);await auth.authStateReady();return{app,auth}}));
  const chosen=candidates.find(c=>c.auth.currentUser?.uid===OWNER_UID&&!c.auth.currentUser?.isAnonymous)||candidates.find(c=>c.app.name==='lets-get-sailing');
  const {app,auth}=chosen;await authSdk.setPersistence(auth,authSdk.browserLocalPersistence);
  // Use the existing shared account and canonical Auth adapter. A diary sign-in is not a new identity system.
  await import('https://nirav2000.github.io/Apps/apps-account.js');
  if(!window.AppsAccount?.bindFirebase)throw Error('Shared account client unavailable.');
  account=window.AppsAccount.bindFirebase({auth,authMod:authSdk,app:APP});
  const Auth=shared.Auth;
  await Auth.init({appId:APP,mode:'shadow',appAdapter:{init:async()=>({user:auth.currentUser,roles:auth.currentUser?.uid===OWNER_UID?['owner']:[]}),onChange:handler=>authSdk.onAuthStateChanged(auth,u=>handler(u,u?.uid===OWNER_UID?['owner']:[])),getIdToken:()=>auth.currentUser?.getIdToken()}});
  const db=fs.getFirestore(app);const requireOwner=()=>{const u=auth.currentUser;const normalised=Auth.requireAuth();if(!u||u.isAnonymous||u.uid!==OWNER_UID||normalised.appUserId!==OWNER_UID)throw Error('Use the existing owner Firebase account.');return u.uid};
  const col=()=>fs.collection(db,'sailingDiary',requireOwner(),'races');
  const retryPermission=async fn=>{try{return await fn()}catch(err){if(err.code!=='permission-denied')throw err;requireOwner();await auth.currentUser.getIdToken(true);return fn()}};
  const transport={async pull(){return retryPermission(async()=>{requireOwner();const snapshot=await fs.getDocsFromServer(col());monitor('read',Math.max(1,snapshot.size),'diary pull');return snapshot.docs.map(d=>({...d.data(),id:d.id}))})},async push(local,payload){return retryPermission(async()=>{const uid=requireOwner();const ref=fs.doc(col(),local.id);let outcome=await fs.runTransaction(db,async tx=>{requireOwner();const snap=await tx.get(ref);monitor('read',1,'diary revision');const remote=snap.exists()?{...snap.data(),id:snap.id}:null;const decision=pushDecision(local,remote);
    if(decision==='already')return {kind:'already',revision:remote.revision};if(decision==='conflict')return {kind:'conflict',remote};
    const rev=(remote?.revision||0)+1, data={app:APP,schema:1,ownerUid:uid,id:local.id,revision:rev,clientVersion:entryVersion(local)||uuid(),createdAt:remote?.createdAt||fs.serverTimestamp(),updatedAt:fs.serverTimestamp(),deleted:!!local._deleted,data:payload};tx.set(ref,data);return {kind:'write',revision:rev}});if(outcome.kind==='write')monitor('write',1,'diary save');return outcome})}};
  const hasOwner=()=>auth.currentUser?.uid===OWNER_UID&&!auth.currentUser?.isAnonymous;
  connection={hasOwner,transport,async signIn(email,password){if(hasOwner())return true;const result=await account.signIn(email,password);if(result.user?.uid!==OWNER_UID){if(chosen.app.name==='lets-get-sailing')await account.signOut();throw Error('This account is not the existing owner. No race data was uploaded.')}Auth.setAppIdentity(auth.currentUser,{roles:['owner']});return true},onAuthChange:handler=>authSdk.onAuthStateChanged(auth,()=>handler(hasOwner()))};
  return connection;
 })().catch(e=>{connecting=null;throw e});return connecting;
}
