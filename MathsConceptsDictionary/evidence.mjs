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
 const detailRef=id=>{if(selected.auth.currentUser?.uid!==ownerUid||!/^[-a-zA-Z0-9]{1,80}$/.test(id))throw Error("Unauthorised attempt");return s.fs.doc(s.fs.getFirestore(selected.a),"families",ownerUid,"learners",learnerId,"progress","dictionary-attempt-"+id)};
 return {store,sync:()=>cloud.sync(),saveDetails:(id,detail)=>s.fs.setDoc(detailRef(id),{app:appId,ownerUid,learnerId,...detail,updatedAt:s.fs.serverTimestamp()}),loadDetails:async id=>{const snap=await s.fs.getDocFromServer(detailRef(id));return snap.exists()?snap.data():null}};
}
