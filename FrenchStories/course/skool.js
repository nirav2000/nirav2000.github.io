import {approve,connect,skoolData,skoolFile} from './cloud.js'
const $=q=>document.querySelector(q), root=$('#courses'), msg=$('#message')
const node=(tag,text='',cl='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cl;return e}
let generation=0,urls=[]
function clear(){for(const u of urls)URL.revokeObjectURL(u);urls=[];root.replaceChildren()}
function media(box,name,record,label,kind){
 const row=node('div'),b=node('button',record?(kind?'Load & play '+label:'Open '+label):label+' · not uploaded')
 b.disabled=!record;row.append(b);box.append(row)
 if(!record)return
 b.onclick=async()=>{const token=generation;b.disabled=true;const bar=node('progress'),status=node('p','Preparing…','muted');row.append(bar,status);bar.max=record.bytes
 try{
  const blob=await skoolFile(record,name,(n,total)=>{bar.value=n;status.textContent=(n/1048576).toFixed(1)+' / '+(total/1048576).toFixed(1)+' MB'})
  if(token!==generation)return
  const url=URL.createObjectURL(blob);urls.push(url);bar.remove();status.remove()
  if(kind){const player=node(kind);player.controls=true;player.src=url;row.append(player);player.play().catch(()=>{});b.remove()}
  else{const a=node('a','Open saved file');a.href=url;a.download=name.split('/').pop();row.append(a);b.remove()}
 }catch{bar.remove();status.textContent='Could not load recording. Retry after refreshing approval.';b.disabled=false}}
}
async function load(action){
 const token=++generation;clear();msg.textContent='Checking private library…'
 try{
  if(action)await action()
  const data=await skoolData()
  if(token!==generation)return
  const courses=Object.values(data.courses).sort((a,b)=>Number(/podcast/i.test(b.title))-Number(/podcast/i.test(a.title)))
  const files=data.cloudFiles;let count=0,total=0
  for(const course of courses){
   const sec=node('section'),group=node('details');group.open=/podcast/i.test(course.title);const lessons=Object.values(course.lessons||{});group.append(node('summary',course.title+' · '+lessons.length+' lessons'))
   for(const lesson of lessons){
    const box=node('details','','lesson');box.append(node('summary',lesson.title||'Lesson'),node('p',lesson.status||'Pending','muted'))
    const missing=Math.max(0,(lesson.expectedVideos||0)-(lesson.videos||[]).length);total+=missing;if(missing)box.append(node('p',missing+' recording(s) awaiting download','muted'));
    for(const v of lesson.videos||[]){const path='media/'+v.file;total++;if(files[path])count++;media(box,path,files[path],v.kind==='audio'?'audio':'video',v.kind==='audio'?'audio':'video')}
    for(const block of lesson.blocks||[]){if(block.text)box.append(node('p',block.text));for(const a of block.assets||[])media(box,a.file,files[a.file],a.text||'Attachment',null)}
    for(const a of lesson.attachments||[]){const audio=/\.(mp3|m4a|wav|ogg|aac|flac|webm)$/.test(a.file);if(audio){total++;if(files[a.file])count++}media(box,a.file,files[a.file],a.text||'Attachment',audio?'audio':null)}
    group.append(box)
   }
   sec.append(group);root.append(sec)
  }
  msg.textContent=courses.length?count+' / '+total+' listed recordings uploaded · '+courses.length+' courses':'No private classroom catalogue uploaded yet. Run the Skool sync on your Mac.'
  $('#approval').hidden=$('#passkey').hidden=true
 }catch{if(token===generation){msg.textContent='Private classroom unavailable. Approve this device or refresh when the cloud publisher is ready.';$('#approval').hidden=$('#passkey').hidden=false}}
}
$('#approval').onclick=()=>load(approve);$('#passkey').onclick=()=>load(connect);$('#reload').onclick=()=>load()
window.addEventListener('pagehide',clear);load()
