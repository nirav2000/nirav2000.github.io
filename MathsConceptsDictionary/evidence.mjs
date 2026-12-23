const base="https://nirav2000.github.io/",sdk="https://www.gstatic.com/firebasejs/12.18.0/";
const MONITOR="https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor";
let setup,passkeyClient;
export async function prepareEvidenceAuth(){
 if(!setup)setup=(async()=>{
  const [config,app,authMod,fs,shared,transport]=await Promise.all([import(base+"Next/firebase-config.js"),import(sdk+"firebase-app.js"),import(sdk+"firebase-auth.js"),import(sdk+"firebase-firestore.js"),import(base+"Apps/learning-evidence/v1/index.js"),import(base+"Apps/learning-evidence/v1/firestore-cloud.js")]);
  const candidates=[];
  for(const name of ["[DEFAULT]","next-learning","maths-concepts-dictionary"]){
   const existing=app.getApps().find(x=>x.name===name);
   if(existing&&existing.options.projectId!==config.firebaseConfig.projectId)continue;
   const a=existing??(name==="[DEFAULT]"?app.initializeApp(config.firebaseConfig):app.initializeApp(config.firebaseConfig,name));
   const auth=authMod.getAuth(a);await authMod.setPersistence(auth,authMod.browserLocalPersistence);await auth.authStateReady();candidates.push({a,auth});
  }
  return {config,authMod,fs,shared,transport,candidates};
 })().catch(e=>{setup=null;throw e});
 return setup;
}
function owner(s){return s.candidates.find(x=>x.auth.currentUser?.uid===s.config.OWNER_UID)}
function available(s){const a=s.candidates.find(x=>!x.auth.currentUser);if(!a)throw Error("Another Firebase account is active. Use the authorised parent account; no existing session was changed.");return a}
async function client(){
 if(passkeyClient)return passkeyClient;
 if(!window.AppsPasskeyAuth)await import(base+"Apps/apps-passkey-auth.js?v=1");
 if(!window.AppsPasskeyAuth?.create)throw Error("Shared App Monitor passkey client unavailable.");
 return passkeyClient=window.AppsPasskeyAuth.create({baseUrl:MONITOR,sessionStoreKey:"app-monitor.admin-session.v2"});
}
async function verifyOwner(s,selected,promise){
 const result=await promise;
 if(result.user.uid!==s.config.OWNER_UID){await s.authMod.signOut(selected.auth);throw Error("This is not the existing authorised parent Firebase account. No learning records were changed.")}
 return selected;
}
async function passkey(s,interactive){
 const selected=available(s),c=await client();let session=c.restoreSession()?await c.validateSession().catch(()=>null):null;
 if(!session||session.method!=="passkey"){
  if(!interactive)return null;
  const status=await fetch(MONITOR+"/owner/french/firebase-token",{method:"GET",cache:"no-store",credentials:"omit"}).catch(()=>null);
  if(status?.status!==405)throw Error("The shared Firebase passkey bridge is unavailable. Use your parent Firebase email/password or linked Google account.");
  session=await c.passkeyLogin();
 }
 if(session?.method!=="passkey")throw Error("A verified parent App Monitor passkey is required.");
 const response=await fetch(MONITOR+"/owner/french/firebase-token",{method:"POST",headers:c.authHeaders(),cache:"no-store",credentials:"omit"});
 if(!response.ok){if(response.status===503)throw Error("The shared Firebase passkey bridge is not configured on its server. Use parent email/password or linked Google instead.");if(response.status===401||response.status===403)throw Error("The parent passkey session expired or was rejected. Sign in again with your parent passkey.");throw Error("Shared Firebase passkey sign-in unavailable ("+response.status+").")}
 const details=await response.json();
 if(details.projectId!==s.config.firebaseConfig.projectId||details.projectId!=="kk-syllabus"||typeof details.customToken!=="string"||details.customToken.length<100)throw Error("Invalid Firebase credential from the shared bridge.");
 return verifyOwner(s,selected,s.authMod.signInWithCustomToken(selected.auth,details.customToken));
}
export async function signInEvidence(method,credentials={}){
 const s=await prepareEvidenceAuth();if(owner(s))return;
 if(method==="passkey"){await passkey(s,true);return}
 const selected=available(s);
 if(method==="google"){await verifyOwner(s,selected,s.authMod.signInWithPopup(selected.auth,new s.authMod.GoogleAuthProvider()));return}
 if(method==="password"){await verifyOwner(s,selected,s.authMod.signInWithEmailAndPassword(selected.auth,credentials.email,credentials.password));return}
 throw Error("Unknown sign-in method.");
}
export async function connectEvidence(learnerId){
 const s=await prepareEvidenceAuth();let selected=owner(s),reason="";
 if(!selected){try{selected=await passkey(s,false)}catch(e){reason=e.message}}
 if(!selected){const e=Error(reason||"The dictionary is unlocked, but Firebase needs the authorised parent sign-in. Use the sign-in options here.");e.code="parent-sign-in-required";throw e}
 const appId="maths-concepts-dictionary",ownerUid=s.config.OWNER_UID;
 const store=s.shared.createEvidenceStore({appId,learnerId,accountId:ownerUid,storage:localStorage});
 const cloud=s.transport.createFirestoreEvidenceCloud({store,db:s.fs.getFirestore(selected.a),auth:selected.auth,firestore:s.fs,ownerUid,learnerId,appId});
 const db=s.fs.getFirestore(selected.a),fs=s.fs,known=new Set(),cache=new Map(),audioCache=new Map(),attemptLists=new Map();let loaded=false,active=null;
 const guard=()=>{if(selected.auth.currentUser?.uid!==ownerUid)throw Error("Unauthorised parent")};
 const path=id=>{guard();if(!/^[-a-zA-Z0-9_.:]{1,240}$/.test(id))throw Error("Invalid document ID");return fs.doc(db,"families",ownerUid,"learners",learnerId,"progress",id)};
 const detailRef=id=>path("dictionary-attempt-"+id), audioRef=(id,i)=>path("dictionary-audio-"+id+"-"+i);
 const canonical=x=>Array.isArray(x)?"["+x.map(canonical).join(",")+"]":x&&typeof x==="object"?"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}":JSON.stringify(x);
 async function sync(refresh=false){if(active)return active;active=(async()=>{guard();if(!loaded||refresh){const result=await cloud.sync();for(const r of store.getEntries())known.add(r.id);loaded=true;if(refresh){cache.clear();audioCache.clear();attemptLists.clear()}return result}let uploaded=0;for(const row of store.getEntries()){if(known.has(row.id))continue;guard();const target=path("evidence-"+appId+"-v1-"+row.id);await fs.runTransaction(db,async tx=>{const old=await tx.get(target);if(old.exists()){if(canonical(old.data()?.event)!==canonical(row))throw Error("Evidence collision; existing record preserved")}else tx.set(target,{schema:1,app:appId,ownerUid,learnerId,event:row,createdAt:fs.serverTimestamp()})});known.add(row.id);uploaded++}return {total:store.getEntries().length,uploaded,downloaded:0}})().finally(()=>active=null);return active}
 async function saveDetails(id,detail){const payload=JSON.stringify(detail);if(new TextEncoder().encode(payload).length>800000)throw Error("Attempt exceeds cloud document limit; local copy retained");await fs.setDoc(detailRef(id),{app:appId,ownerUid,learnerId,schema:2,test:detail.test,day:detail.day,payload,updatedAt:fs.serverTimestamp()});cache.set(id,detail);if(attemptLists.has(detail.test))attemptLists.get(detail.test).set(id,{id,detail,at:new Date().toISOString()})}
 async function loadDetails(id,force=false){guard();if(!force&&cache.has(id))return cache.get(id);const snap=await fs.getDocFromServer(detailRef(id));const raw=snap.exists()?snap.data():null;if(raw&&(raw.ownerUid!==ownerUid||raw.learnerId!==learnerId||raw.app!==appId))throw Error("Attempt scope mismatch");const detail=raw?.payload?JSON.parse(raw.payload):raw;cache.set(id,detail);return detail}
 async function listDetails(test){guard();if(attemptLists.has(test))return [...attemptLists.get(test).values()];const col=fs.collection(db,"families",ownerUid,"learners",learnerId,"progress"),query=fs.query(col,fs.where("test","==",test)),snap=await fs.getDocsFromServer(query),rows=new Map();snap.forEach(doc=>{if(!doc.id.startsWith("dictionary-attempt-"))return;const d=doc.data();if(d.app!==appId||d.ownerUid!==ownerUid||d.learnerId!==learnerId)throw Error("Attempt scope mismatch");const id=doc.id.slice("dictionary-attempt-".length),detail=d.payload?JSON.parse(d.payload):d;cache.set(id,detail);rows.set(id,{id,detail,at:d.updatedAt?.toDate?.().toISOString()??detail.recordedAt??null})});attemptLists.set(test,rows);return [...rows.values()]}
 async function saveAudio(blob,id=crypto.randomUUID()){guard();if(blob.size>4000000||!blob.size)throw Error("Recording must be between 1 byte and 4 MB");const bytes=new Uint8Array(await blob.arrayBuffer()),size=180000,count=Math.ceil(bytes.length/size);for(let i=0;i<count;i++){const chunk=bytes.subarray(i*size,(i+1)*size);let binary="";for(let k=0;k<chunk.length;k+=8192)binary+=String.fromCharCode(...chunk.subarray(k,k+8192));await fs.setDoc(audioRef(id,i),{app:appId,ownerUid,learnerId,data:btoa(binary),index:i})}const meta={id,count,type:blob.type||"audio/webm",size:blob.size};audioCache.set(id,blob);return meta}
 async function loadAudio(meta,force=false){guard();if(!meta||!Number.isInteger(meta.count)||meta.count<1||meta.count>23)throw Error("Invalid recording metadata");if(!force&&audioCache.has(meta.id))return audioCache.get(meta.id);const parts=[];for(let i=0;i<meta.count;i++){const snap=await fs.getDocFromServer(audioRef(meta.id,i)),d=snap.data();if(!snap.exists()||d.ownerUid!==ownerUid||d.learnerId!==learnerId||d.app!==appId||d.index!==i)throw Error("Recording unavailable or incomplete");parts.push(Uint8Array.from(atob(d.data),c=>c.charCodeAt(0)))}const blob=new Blob(parts,{type:meta.type});if(blob.size!==meta.size)throw Error("Recording size mismatch");audioCache.set(meta.id,blob);return blob}
 async function diagnostic(){const audioId="probe-"+crypto.randomUUID(),sample=new Blob([new Uint8Array([82,73,70,70,38,0,0,0,87,65,86,69,102,109,116,32,16,0,0,0,1,0,1,0,64,31,0,0,128,62,0,0,2,0,16,0,100,97,116,97,2,0,0,0,0,0])],{type:"audio/wav"});const created=[];try{const meta=await saveAudio(sample,audioId);for(const day of [0,1,7,30]){const id="probe-"+crypto.randomUUID(),detail={test:"diagnostic-probe",day,answers:{q:"test day "+day},notes:{q:"temporary diagnostic "+day},visuals:{q:[[0.1,0.2]]},recordings:{q:meta}};created.push(id);await saveDetails(id,detail);const read=await loadDetails(id,true);if(canonical(read)!==canonical(detail))throw Error("Round-trip mismatch on day "+day)}const audio=await loadAudio(meta,true);if(canonical([...new Uint8Array(await audio.arrayBuffer())])!==canonical([...new Uint8Array(await sample.arrayBuffer())]))throw Error("Recording round-trip mismatch");return true}finally{const results=await Promise.allSettled([fs.deleteDoc(audioRef(audioId,0)),...created.map(id=>fs.deleteDoc(detailRef(id)))]);created.forEach(id=>cache.delete(id));audioCache.delete(audioId);if(results.some(x=>x.status==="rejected"))throw Error("Diagnostic cleanup failed; temporary probe records may remain")}}

 return {store,sync,saveDetails,loadDetails,listDetails,saveAudio,loadAudio,diagnostic};
}

