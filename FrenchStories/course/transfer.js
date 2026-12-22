import {approve,verify,connect,upload,push,coverage,latest,skoolLatest} from './cloud.js'
const login=document.querySelector('#login'),message=document.querySelector('#message')
const button=document.querySelector('#approve')
let busy=false,notice=''
button.onclick=async()=>{busy=true;button.disabled=true;try{await approve();notice='';ready(true)}catch(e){notice=e.message;ready(false)}finally{busy=false;button.disabled=false}}
function ready(ok){
 button.hidden=ok
 login.hidden=ok
 message.textContent=ok?'Connected. Return to the collector.':notice||'Use your passkey or request approval from App Monitor.'
 return ok
}
login.onclick=async()=>{try{await connect();ready(true)}catch{ready(false)}}
window.fsTransfer={
 check:async()=>{try{await verify();return ready(true)}catch(e){if(!busy&&e.message.startsWith('Recovery')&&!notice)notice=e.message;return ready(false)}},
 latest,skoolLatest,coverage,push,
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
