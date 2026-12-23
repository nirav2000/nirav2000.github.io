export async function connectEvidence(learnerId){
 const base="https://nirav2000.github.io/",sdk="https://www.gstatic.com/firebasejs/12.18.0/";
 const [config,app,authMod,fs,shared,transport]=await Promise.all([import(base+"Next/firebase-config.js"),import(sdk+"firebase-app.js"),import(sdk+"firebase-auth.js"),import(sdk+"firebase-firestore.js"),import(base+"Apps/learning-evidence/v1/index.js"),import(base+"Apps/learning-evidence/v1/firestore-cloud.js")]);
 let selected;
 for(const name of ["[DEFAULT]","next-learning"]){
  const a=app.getApps().find(x=>x.name===name)??(name==="[DEFAULT]"?app.initializeApp(config.firebaseConfig):app.initializeApp(config.firebaseConfig,name));
  const auth=authMod.getAuth(a);await auth.authStateReady();
  if(auth.currentUser?.uid===config.OWNER_UID){selected={a,auth};break}
 }
 if(!selected)throw Error("No shared Firebase parent session. Sign in to the existing learning app first, then return and connect.");
 const appId="maths-concepts-dictionary",ownerUid=config.OWNER_UID;
 const store=shared.createEvidenceStore({appId,learnerId,accountId:ownerUid,storage:localStorage});
 const cloud=transport.createFirestoreEvidenceCloud({store,db:fs.getFirestore(selected.a),auth:selected.auth,firestore:fs,ownerUid,learnerId,appId});
 return {store,sync:()=>cloud.sync()};
}
