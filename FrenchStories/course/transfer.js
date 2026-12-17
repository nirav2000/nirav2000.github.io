import {verify,connect,upload,push,coverage,latest} from './cloud.js'
const login=document.querySelector('#login'),message=document.querySelector('#message')
function ready(ok){
 login.hidden=ok
 message.textContent=ok?'Connected. Return to the collector.':'Use your App Monitor passkey to start or resume automatic uploads.'
 return ok
}
login.onclick=async()=>{try{await connect();ready(true)}catch{ready(false)}}
window.fsTransfer={
 check:async()=>{try{await verify();return ready(true)}catch{return ready(false)}},
 latest,coverage,push,
 send:async()=>{
  const input=document.querySelector('#parcel')
  try{
   await verify()
   const [zip,index]=input.files
   if(!zip||!index||index.size>2097152)throw Error('Invalid bundle')
   return await upload(zip,JSON.parse(await index.text()))
  }finally{input.value=''}
 }
}
window.fsTransfer.check()
