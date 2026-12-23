export const RATINGS=["Not understood","With help","Independently","Can transfer"];
export const BLOCK_TYPES=["select","symbols","scatter","grid","drawing","text","amounts","sticks","placevalue","photoRows","questions"];
export function topics(data){return data.units.flatMap(unit=>unit.topics.map(t=>({...t,unit:unit.id,unitTitle:unit.title})))}
export function validate(data){
 if(data.schemaVersion!==1||topics(data).length!==45||topics(data).some((t,i)=>t.id!==String(i+1).padStart(2,"0")))throw Error("Invalid 45-topic catalogue");
 const ids=new Set(Object.keys(data.concepts));
 for(const t of topics(data)){for(const id of t.concepts)if(!ids.has(id))throw Error("Unknown concept "+id);if(t.assessmentId&&!data.assessments[t.assessmentId])throw Error("Unknown assessment "+t.assessmentId);}
 for(const r of Object.values(data.assessments)){
  if(r.conceptIds.some(id=>!ids.has(id)))throw Error("Invalid reference concepts");
  if(r.ratings.join("|")!==RATINGS.join("|"))throw Error("Invalid rating labels");
  const pids=new Set(), rowIds=new Set();
  for(const row of r.trackerRows??[]){if(!row.id||rowIds.has(row.id)||!row.label||!row.conceptIds.length||row.conceptIds.some(id=>!ids.has(id)))throw Error("Invalid tracker row");rowIds.add(row.id)}
  for(const s of r.sections){
   for(const p of s.prompts){if(!p.id||pids.has(p.id)||!p.text||!Array.isArray(p.conceptIds)||p.conceptIds.some(id=>!ids.has(id)))throw Error("Invalid question");pids.add(p.id)}
   const covered=[];
   for(const b of s.blocks??[]){
    if(!BLOCK_TYPES.includes(b.type))throw Error("Unknown widget");
    if(b.type==="questions"){for(let i=b.start;i<=b.end;i++)covered.push(i)}
    for(const mode of b.modes??[])if(!s.prompts[mode.prompt-1]||!["circle","underline","colour"].includes(mode.mark))throw Error("Invalid selection mode");
    if(b.type==="drawing"&&!s.prompts[b.prompt-1])throw Error("Invalid drawing");
    if(b.type==="photoRows"&&b.items.some(x=>!/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(x.image)))throw Error("Invalid photo");
   }
   if(r.status==="approved"&&(covered.length!==s.prompts.length||covered.some((v,i)=>v!==i+1)))throw Error("Missing or reordered questions");
  }
  if(r.status==="approved"&&(!r.trackerRows?.length||r.sections.some(s=>!s.prompts.length)||r.conceptIds.some(id=>!data.concepts[id].definition)||!r.sourceVersion))throw Error("Approved reference must have complete questions, definitions and source version");
 }
 return data;
}
export function tracker(rowIds,ratings){const values=rowIds.map(id=>ratings[id]).filter(v=>Number.isInteger(v)&&v>=0&&v<=3);return {assessed:values.length,independent:values.filter(v=>v>=2).length,transfer:values.filter(v=>v===3).length,total:rowIds.length}}
export function report(data,assessmentId,ratings,answers,visuals={},phase="baseline",date=new Date()){
 const ref=data.assessments[assessmentId], rows=ref.trackerRows;
 return {schemaVersion:1,referenceId:ref.id,referenceStatus:ref.status,sourceVersion:ref.sourceVersion,phase,recordedAt:date.toISOString(),ratings:Object.fromEntries(rows.filter(row=>Number.isInteger(ratings[row.id])).map(row=>[row.id,{concept:row.label,conceptIds:row.conceptIds,rating:ratings[row.id],label:RATINGS[ratings[row.id]]}])),answers,visuals,summary:tracker(rows.map(row=>row.id),ratings),reviewDates:ref.reviewDays.map(days=>({days,due:new Date(date.getTime()+days*86400000).toISOString().slice(0,10)}))}
}
export function toggleSelection(selected,index){return selected.includes(index)?selected.filter(x=>x!==index):[...selected,index].sort((a,b)=>a-b)}
export function reportText(report){return [report.referenceId+" · "+report.recordedAt,"Concepts assessed: "+report.summary.assessed+"/"+report.summary.total,"Independently understood: "+report.summary.independent+"/"+report.summary.total,...Object.values(report.ratings).map(r=>r.concept+": "+r.rating+" — "+r.label),"","Assessment evidence (JSON)",JSON.stringify(report,null,2)].join("\n")}
