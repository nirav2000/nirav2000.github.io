/* Opt-in family sync via existing kk-syllabus owner-only Firestore path.
   Public Firebase web settings match the existing family learning apps.
   No credentials, user names or private records in this public app shell. */
const config={apiKey:'AIzaSyDrreK9rhsoOpIYNr4QeNZ7CsXgQiMPW0E',authDomain:'kk-syllabus.firebaseapp.com',projectId:'kk-syllabus',storageBucket:'kk-syllabus.firebasestorage.app',messagingSenderId:'821660665663',appId:'1:821660665663:web:c708860329bb97dc24758a'};
const base='https://www.gstatic.com/firebasejs/10.14.1/';
const Apps='https://nirav2000.github.io/Apps/';
let ctx=null;
export async function connectCloud(onAuth){
 if(ctx)return ctx;
 const [app,authmod,firestore,transport]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js'),import(Apps+'learning-evidence/v1/firestore-cloud.js')]);
 const firebase=app.getApps().find(a=>a.name==='[DEFAULT]')||app.initializeApp(config);const auth=authmod.getAuth(firebase),db=firestore.getFirestore(firebase);
 ctx={auth,db,firestore,authmod,transport};
 authmod.onAuthStateChanged(auth,onAuth);return ctx;
}
export async function login(email,password){if(!ctx)throw Error('Connect Firebase first');return ctx.authmod.signInWithEmailAndPassword(ctx.auth,email,password)}
export async function logout(){if(ctx)await ctx.authmod.signOut(ctx.auth)}
export async function syncLedger(ownerUid,learnerId,getRows,ingest){
 if(!ctx||ctx.auth.currentUser?.uid!==ownerUid)throw Error('Authenticated family account required');
 const appId='sightread-studio-v3',scope={appId,accountId:ownerUid,learnerId};
 const rows=()=>getRows().map(row=>({id:row.id,...scope,payload:row}));
 const store={scope,getEntries:rows,ingest(incoming){if(ctx.auth.currentUser?.uid!==ownerUid)throw Error('Account changed during sync');ingest(incoming.map(x=>x.payload))}};
 const cloud=ctx.transport.createFirestoreEvidenceCloud({store,db:ctx.db,auth:ctx.auth,firestore:ctx.firestore,ownerUid,learnerId,appId});
 return cloud.sync();
}
export async function loadSharedSDK(){return import(Apps+'learning/v1/index.js')}
export function enableMonitor(){
 if(window.AppMonitor)return;window.APP_MONITOR_APP='SightReadStudio-v3';
 const s=document.createElement('script');s.src=Apps+'app-monitor.js?v=5';s.async=true;document.head.append(s);
}
