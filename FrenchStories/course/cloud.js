// Local playback uses the collector's authenticated loopback service.
// The remote shell runs only on the existing shared passkey origin.
export const local=location.hostname==='127.0.0.1'
const origin='https://nirav2000.github.io'
let approval
const scope=location.pathname.endsWith('/transfer.html')?'frenchstories-sync':'frenchstories-reader'
async function client(){
 await import('/Apps/device-client.js')
 return window.AppDevice.client(scope)
}
export async function approve(){
 await (await client()).request()
 await verify()
}
let auth,verified=false,version='',cacheName='frenchstories-private-v1',urls=new Map()
const key=f=>new URL('./saved/'+f,location.href).href
export function status(){return local?'Refresh library':verified?'Sync progress':'Use passkey'}
async function init(){
 if(local||auth)return
 if(location.origin!==origin)throw Error('Unapproved host')
 await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/Apps/apps-passkey-auth.js';script.onload=resolve;script.onerror=reject;document.head.append(script)})
 auth=window.AppsPasskeyAuth.create({baseUrl:'https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor',sessionStoreKey:'app-monitor.admin-session.v2'})
 auth.restoreSession()
}
export async function verify(){
 // Restore a validated, scoped approval from any tab in this browser profile.
 const key='approved.v1.'+scope
 if(localStorage.getItem(key)||sessionStorage.getItem(key)){
  const c=await client()
  try{const x=await c.check();if(x){approval=c;verified=true;firebase=null;return}}
  catch(e){if(![401,403].includes(e.status)){verified=false;throw e}}
 }
 approval=null
 await init();auth.restoreSession();const d=await auth.validateSession()
 verified=d?.ok===true&&d.method==='passkey'&&Date.parse(d.expiresAt)>Date.now()
 if(!verified){firebase=null;throw Error(d?.method==='recovery'?'Recovery sign-in detected. Request approval in App Monitor.':'Sign in required')}
}
export async function connect(){
 if(local)return
 if(approval)return verify()
 await init();await auth.passkeyLogin()
 await verify()
}
async function remote(url,opts={}){
 if(!verified)throw Error('Not signed in')
 const r=await fetch(url,{...opts,headers:{Authorization:'Bearer '+(approval?approval.token():auth.session.token),...opts.headers},cache:'no-store',redirect:'error'})
 if([401,403].includes(r.status))verified=false
 if(!r.ok)throw Error('Cloud request failed')
 return r
}
export async function catalog(){
 let data
 if(local){
  let response
  try{response=await fetch('./reader-data.json',{cache:'no-store'})}
  catch{response=await (await caches.open(cacheName)).match(key('reader-data.json'))}
  if(!response?.ok)throw Error('Open the collector')
  data=await response.json()
  try{await (await caches.open(cacheName)).put(key('reader-data.json'),new Response(JSON.stringify(data)))}catch{}
 }else{
  await verify()
  version=await latest()
  if(!version)return {version:1,art:{},lessons:[],gaps:[],words:{},cards:[],matched:0,pending:true}
  const response=await remote(readURL+catalogId+'/'+version+'/file/library.gz')
  data=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
  parts=data.parts||{};data.release=version
 }
 if(data.version!==1||!Array.isArray(data.lessons))throw Error('Invalid catalogue')
 return data
}
async function file(name){
 const m=/^(audio|images|fonts)\/([a-f0-9]{64})\.(mp3|wav|aac|m4a|ogg|webm|flac|jpg|png|avif|webp|gif|woff2|woff|ttf|otf)$/.exec(name)
 if(!m)throw Error('Invalid media')
 const cache=local?await caches.open(cacheName):null,cached=await cache?.match(key(name))
 if(cached)return cached
 if(!local&&!hashPattern.test(parts[name]))throw Error('Missing media version')
 const res=local?await fetch('./'+name):await remote(readURL+mediaId+'/'+parts[name]+'/file/'+name)
 if(!res.ok)throw Error('No file')
 const bytes=await res.arrayBuffer()
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
 if(hash!==m[2])throw Error('Corrupt recording')
 const type=(m[1]==='audio'?'audio/':m[1]==='fonts'?'font/':'image/')+({mp3:'mpeg',m4a:'mp4',jpg:'jpeg'}[m[3]]||m[3])
 const response=new Response(bytes,{headers:{'Content-Type':type}})
 await cache?.put(key(name),response.clone());return response
}
export async function asset(name){
 if(!urls.has(name)){
  const blob=await (await file(name)).blob()
  if(urls.size>=192){const first=urls.keys().next().value;URL.revokeObjectURL(urls.get(first));urls.delete(first)}
  urls.set(name,URL.createObjectURL(blob))
 }
 return urls.get(name)
}
export async function pin(lesson){
 const pending=[...new Set([...lesson.images,...lesson.lines.flatMap(x=>Object.values(x.audio))])]
 await Promise.all(Array.from({length:4},async()=>{while(pending.length)await file(pending.pop())}))
}
const storeURL='https://shared-resource-storage.nirav2000-github.workers.dev'
const readURL=storeURL+'/resources/v1/',writeURL=storeURL+'/resource-publish/v1/'
const catalogId='rd-frenchstories-live',mediaId='rd-frenchstories-media'
const skoolCatalog='rd-frenchstories-skool-live',skoolMedia='rd-frenchstories-skool-media'
const hashPattern=/^[a-f0-9]{64}$/
let parts={},firebase
export async function latest(collection=catalogId){
 collection=collection||catalogId
 if(collection!==catalogId&&collection!==skoolCatalog)throw Error('Invalid catalogue')
 if(!verified)throw Error('Passkey required')
 const r=await fetch(readURL+collection+'/latest',{headers:{Authorization:'Bearer '+(approval?approval.token():auth.session.token)},cache:'no-store',redirect:'error'})
 if(r.status===404)return ''
 if(!r.ok)throw Error('Cannot verify the cloud catalogue')
 const v=(await r.json()).version
 if(!hashPattern.test(v))throw Error('Invalid release')
 return v
}
export async function upload(zip,index){
 if(![mediaId,catalogId,skoolMedia,skoolCatalog].includes(index.collection)||zip.size!==index.archiveSize||!hashPattern.test(index.version))throw Error('Invalid upload')
 const url=writeURL+index.collection+'/'+index.version+'/'
 async function send(action,payload,id){
  const part=payload instanceof Blob,headers=part?{}:{'Content-Type':'application/json'}
  if(id)headers['X-Upload-Id']=id
  const r=await remote(url+action,{method:part?'PUT':'POST',headers,body:part?payload:JSON.stringify(payload)})
  return r.json()
 }
 const staging=await send('begin',{archiveSize:zip.size})
 try{
  if(staging.partSize!==8388608)throw Error('Unexpected part size')
  const chunks=Array(Math.ceil(zip.size/staging.partSize));let next=0
  let failure
  await Promise.allSettled(Array.from({length:Math.min(3,chunks.length)},async()=>{while(!failure&&next<chunks.length){const n=next++;try{chunks[n]=await send('part/'+staging.id+'/'+(n+1),zip.slice(n*staging.partSize,(n+1)*staging.partSize),staging.uploadId)}catch(e){failure=e;throw e}}}))
  if(failure)throw failure
  const receipt=await send('finish/'+staging.id,{index,parts:chunks},staging.uploadId)
  if(!receipt.ok||receipt.version!==index.version||receipt.collection!==index.collection)throw Error('Receipt mismatch')
  return receipt.version
 }catch(e){
  try{await send('abort/'+staging.id,{},staging.uploadId)}catch{}
  throw e
 }
}
async function json(url,options){
 const r=await fetch(url,{cache:'no-store',redirect:'error',credentials:'omit',...options})
 if(!r.ok)throw Error('Service unavailable')
 return r.json()
}
async function loginFirebase(){
 if(!verified)throw Error('Passkey required')
 if(firebase?.until>Date.now())return firebase
 const {firebaseConfig,OWNER_UID}=await import('/Next/firebase-config.js')
 const ticket=await json('https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor/owner/french/firebase-token',{method:'POST',headers:auth.authHeaders()})
 if(ticket.projectId!=='kk-syllabus'||firebaseConfig.projectId!==ticket.projectId||!ticket.customToken)throw Error('Invalid project')
 const id=await json('https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key='+encodeURIComponent(firebaseConfig.apiKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:ticket.customToken,returnSecureToken:true})})
 if(!id.idToken||!OWNER_UID||(id.localId&&id.localId!==OWNER_UID))throw Error('No identity')
 const base='https://firestore.googleapis.com/v1/projects/kk-syllabus/databases/(default)/documents/families/'+encodeURIComponent(OWNER_UID)+'/learners/adult/progress/frenchstories-v1-'
 return firebase={base,until:Date.now()+Math.min(3300,Number(id.expiresIn)||3000)*1000,headers:{Authorization:'Bearer '+id.idToken,'Content-Type':'application/json'}}
}
async function doc(name,method='GET',data,condition=''){
 if(approval)return approval.progress({name,method,data,condition})
 const {base,headers}=await loginFirebase()
 const raw=JSON.stringify(data)
 if(raw&&new TextEncoder().encode(raw).length>800000)throw Error('Progress too large')
 const r=await fetch(base+name+condition,{method,cache:'no-store',redirect:'error',headers,body:raw?JSON.stringify({fields:{payload:{stringValue:raw}}}):undefined})
 if(method==='GET'&&r.status===404)return {value:{}}
 if(method==='PATCH'&&[409,412,400].includes(r.status))return null
 if(!r.ok){firebase=null;throw Error('Firestore unavailable')}
 const d=await r.json()
 return {value:JSON.parse(d.fields.payload.stringValue),time:d.updateTime}
}
export async function coverage(report){
 if(local||!verified)return null
 const result=report?await doc('coverage','PATCH',report):await doc('coverage')
 if(!result)throw Error('Coverage not saved')
 return {...result.value,updated:result.time}
}
export function merge(previous,state){
 const result=Object.create(null)
 for(const set of [previous,state])for(const [k,x] of Object.entries(set)){
  if(!/^(last$|(?:done|mark|word|at|review|personal):)/.test(k)||!Number.isSafeInteger(x?.t)||!Object.hasOwn(x,'v'))continue
  if(!result[k]||x.t>result[k].t)result[k]=x
 }
 return result
}
export async function push(state){
 if(local)return {}
 if(!verified||!navigator.onLine)throw Error('Connection needed')
 for(let i=0;i<4;i++){
  const before=await doc('reading'),combined=merge(before.value,state)
  if(JSON.stringify(before.value)===JSON.stringify(combined))return combined
  const condition=before.time?'updateTime='+encodeURIComponent(before.time):'exists=false'
  if(await doc('reading','PATCH',combined,'?currentDocument.'+condition))return combined
 }
 throw Error('Concurrent edits')
}

export async function skoolLatest(){return latest(skoolCatalog)}
export async function skoolData(){
 await verify()
 const version=await skoolLatest()
 if(!version)return {courses:{},cloudFiles:{}}
 const r=await remote(readURL+skoolCatalog+'/'+version+'/file/catalogue.json')
 const data=await r.json()
 if(!data.courses||typeof data.courses!=='object'||!data.cloudFiles)throw Error('Invalid classroom catalogue')
 return data
}
export async function skoolFile(record,name,progress=()=>{}){
 if(!record||!hashPattern.test(record.sha256)||!Array.isArray(record.parts)||!record.parts.length||
 !Number.isSafeInteger(record.bytes)||record.bytes<=0||record.parts.some(p=>!hashPattern.test(p.version)||!Number.isSafeInteger(p.bytes)||p.bytes<1||p.bytes>384*1024*1024)||record.parts.reduce((n,p)=>n+p.bytes,0)!==record.bytes)throw Error('Invalid recording manifest')
 const ext=name.split('.').pop(),types={mp4:'video/mp4',m4a:'audio/mp4',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',aac:'audio/aac',flac:'audio/flac',webm:'audio/webm',pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',webp:'image/webp'}
 const chunks=[];let done=0
 for(const part of record.parts){
  const r=await remote(readURL+skoolMedia+'/'+part.version+'/file/recording.bin')
  const reader=r.body.getReader();let bytes=0,blocks=[]
  try{while(true){const {done:end,value}=await reader.read();if(end)break;bytes+=value.byteLength;if(bytes>part.bytes)throw Error('Media length mismatch');blocks.push(value);progress(done+bytes,record.bytes)}}finally{await reader.cancel().catch(()=>{})}
  if(bytes!==part.bytes)throw Error('Media length mismatch')
  chunks.push(new Blob(blocks));done+=bytes
 }
 const blob=new Blob(chunks,{type:types[ext]||'application/octet-stream'})
 // Small files get an end-to-end hash; larger immutable archive parts were verified at publication.
 if(blob.size<=64*1024*1024){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==record.sha256)throw Error('Recording hash mismatch')}
 return blob
}
