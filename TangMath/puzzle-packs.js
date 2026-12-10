/* Private indexed puzzle packs: filename convention and pairing only, never PDF bytes. */
(function(root){
"use strict";
const collection="rd-tang-math-puzzles-2026";
const packs=[{id:"tt1",label:"Tangy Tuesday · Pack 1",grades:6},{id:"tt2",label:"Tangy Tuesday · Pack 2",grades:6},{id:"tt3",label:"Tangy Tuesday · Pack 3",grades:6},{id:"ww1",label:"Wordy Wednesday · Pack 4",grades:7}];
const grades=["Kindergarten","Grade 1","Grade 2","Grade 3","Grade 4","Grade 5","M"];
const expected=19*packs.reduce((n,p)=>n+p.grades,0)*2;
function parse(path){
 const name=String(path).split("/").pop();
 const m=/^(0[1-9]|1[0-9])(tt[1-3]|ww1)([0-6])(a?)\.pdf$/i.exec(name);
 if(!m)return null;
 const week=Number(m[1]),pack=m[2].toLowerCase(),grade=Number(m[3]),p=packs.find(p=>p.id===pack);
 if(!p||grade>=p.grades)return null;
 return {week,pack,grade,answer:m[4].toLowerCase()==="a",name};
}
function filename(week,pack,grade,answer=false){return String(week).padStart(2,"0")+pack+grade+(answer?"a":"")+".pdf"}
function catalogue(index){
 if(index?.collection!==collection||!Number.isSafeInteger(index.archiveSize)||index.archiveSize<1||!index.entries||typeof index.entries!=="object")throw Error("Invalid puzzle archive index");
 const files=new Map(),duplicates=new Set();
 let other=0;
 for(const [path,e] of Object.entries(index.entries)){
  const meta=parse(path);
  if(!meta||e?.type!=="application/pdf"||!Number.isSafeInteger(e.offset)||!Number.isSafeInteger(e.length)||e.offset<0||e.length<=0||e.offset+e.length>index.archiveSize){other++;continue}
  const key=filename(meta.week,meta.pack,meta.grade,meta.answer);
  if(files.has(key)||duplicates.has(key)){files.delete(key);duplicates.add(key);continue}
  files.set(key,{path,bytes:e.length,meta});
 }
 const groups=[];
 for(let week=1;week<=19;week++)for(const p of packs)for(let grade=0;grade<p.grades;grade++){
  const worksheet=files.get(filename(week,p.id,grade))||null,answer=files.get(filename(week,p.id,grade,true))||null;
  groups.push({week,pack:p.id,packLabel:p.label,grade,gradeLabel:grades[grade],worksheet,answer});
 }
 return {files,groups,expected,available:files.size,missing:expected-files.size,duplicates:duplicates.size,other};
}
function filters(query){
 const q=typeof query==="string"?new URLSearchParams(query):query;
 const week=Number(q.get("week")),grade=q.get("grade"),pack=q.get("pack");
 return {week:Number.isInteger(week)&&week>=1&&week<=19?week:19,grade:grade!==null&&/^[0-6]$/.test(grade)?grade:"all",pack:packs.some(p=>p.id===pack)?pack:"all"};
}
root.TangPuzzlePacks=Object.freeze({collection,packs,grades,expected,parse,filename,catalogue,filters});
})(globalThis);
