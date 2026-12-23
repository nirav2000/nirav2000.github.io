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
export const REVIEW_DAYS=[1,7,30];
export function checkQuestion(p,answer,visual){
 const c=p.check;if(!c||c.kind==="parent")return null;
 if(c.kind==="selection"||c.kind==="selection-count"){if(!Array.isArray(visual)||!visual.length)return null;const s=[...visual].sort((a,b)=>a-b).join(",");return c.kind==="selection"?c.sets.some(x=>[...x].sort((a,b)=>a-b).join(",")===s):visual.length===c.count}
 const a=String(answer??"").trim();if(!a)return null;
 if(c.kind==="number"){const n=a.replace(/[,£\s]/g,"");return /^-?\d+(\.\d+)?$/.test(n)&&Number(n)===c.value}
 if(c.kind==="permutation"){const n=a.replace(/[,\s]/g,"");return /^[1-9]\d*$/.test(n)&&n!==c.original&&[...n].sort().join("")===[...c.digits].sort().join("")}
 if(c.kind==="text")return c.values.some(v=>v.toLowerCase()===a.toLowerCase().replace(/[.!?]$/,""));
 return null;
}
export function testFor(ref,id,day=0){return day?ref.reviewForms[String(day)]?.[id]:ref.sections.find(s=>s.id===id)}
const dayString=d=>new Date(d).toISOString().slice(0,10);
export function reviewSchedule(entries,id,now=new Date()){
 const anchors=entries.filter(e=>e.source?.kind==="dictionary-teaching"&&e.source.ref===id).sort((a,b)=>new Date(b.at)-new Date(a.at));
 const anchor=anchors[0]?dayString(anchors[0].at):null;
 return {anchor,items:REVIEW_DAYS.map(day=>{const due=anchor?dayString(Date.parse(anchor)+day*86400000):null;const done=due&&entries.some(e=>e.source?.kind==="dictionary-complete"&&e.source.ref===id+":"+day+":"+anchor&&dayString(e.at)>=due);return {day,due,status:done?"Completed":!due?"Not scheduled":due>dayString(now)?"Upcoming":"Available"}})};
}
export function sectionEvidence(section,state,day,anchor,now=new Date()){
 if(day&&!anchor)throw Error("No teaching date");const at=now.toISOString(),phase=day?"retrieval":section.id==="transfer"?"transfer":"diagnostic";
 const event=(suffix,concept,source,extra={})=>({id:state.id+"-"+suffix,concept:"maths:dictionary:"+concept,phase,at,updatedAt:at,source,...(day?{taughtAt:anchor}:{}),...extra});
 return [...section.prompts.map(p=>event(p.id,p.conceptIds[0],{kind:"dictionary-question",ref:section.id+":"+day+":"+p.id+(section.seed?":seed="+section.seed:"")},{correct:state.grades[p.id],support:state.support[p.id]??"unknown",novel:section.id==="transfer"&&state.novel===true})),
 ...Object.entries(state.ratings).map(([id,r])=>event("rating-"+id,id,{kind:"dictionary-rating",ref:section.id+":"+day+":"+id+":"+r})),
 event("complete",section.id,{kind:"dictionary-complete",ref:section.id+":"+day+":"+(anchor??"baseline")})];
}

// Deterministic parameterised forms. Prompts and marking keys are generated together.
export function seeded(seed){let x=2166136261;for(const c of String(seed))x=Math.imul(x^c.charCodeAt(0),16777619);return ()=>{x+=0x6D2B79F5;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
export function generateForm(ref,id,seed){
 const s=structuredClone(testFor(ref,id)),cfg=ref.generatorConfig[id],rnd=seeded(id+":"+seed),n=(a,b)=>a+Math.floor(rnd()*(b-a+1)),pick=a=>a[n(0,a.length-1)],shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=n(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
 const p=s.prompts,b=s.blocks,txt=(i,t)=>p[i-1].text=t,check=(i,c)=>p[i-1].check=c,num=(i,value)=>check(i,{kind:"number",value}),sel=(i,sets)=>check(i,{kind:"selection",sets}),words=(i,...values)=>check(i,{kind:"text",values}),guide=(i,guidance)=>check(i,{kind:"parent",guidance});
 if(id==="A"){const items=shuffle([...shuffle(Array.from({length:10},(_,i)=>String(i))).slice(0,3),String(n(10,99)),String(n(100,999)),...shuffle(cfg.words).slice(0,3)]);b[0].items=items;sel(1,[items.flatMap((v,i)=>/^\d$/.test(v)?[i]:[])]);sel(2,[items.flatMap((v,i)=>/^\d+$/.test(v)?[i]:[])]);txt(1,pick(cfg.wordings));const a=n(1,9),z=n(0,9),c=pick(Array.from({length:10},(_,i)=>i).filter(i=>i!==a&&i!==z));const digits=[a,z,c,z].join("");b[2].items=digits.split("");num(4,4);num(5,new Set(digits).size);check(6,{kind:"permutation",digits,original:digits})}
 if(id==="B"){const count=n(5,12);b[0].points=shuffle(Array.from({length:20},(_,i)=>[10+(i%5)*20+n(-3,3),12+Math.floor(i/5)*25+n(-3,3)])).slice(0,count);num(1,count);txt(1,pick(cfg.wordings))}
 if(id==="C"){const [one,many,a,z]=pick(cfg.contexts),pairs=n(2,5),total=pairs*2,k=n(2,Math.min(total,4));b[0].items=Array.from({length:total},()=>pick([a,z]));b[2].items=Array.from({length:pairs},()=>a+" "+z);txt(1,"Circle one "+one+".");txt(2,"Circle "+k+" "+many+".");check(2,{kind:"selection-count",count:k});txt(3,"If one "+one+" is the counting unit, how many units are there?");num(3,total);txt(4,"If a pair of "+many+" is now the unit, circle one unit.");num(5,pairs);txt(6,"Has the number of "+many+" changed? Explain.");guide(6,"No. There are still "+total+" "+many+". Grouping them into "+pairs+" pairs changes the counting unit, not the number of individual objects.")}
 if(id==="D"){const rows=n(2,4),cols=n(3,5),column=k=>Array.from({length:rows},(_,i)=>i*cols+k),row=k=>Array.from({length:cols},(_,i)=>k*cols+i),c=n(1,cols-1),r=n(0,rows-1),ord=["first","second","third","fourth","fifth"];b[0].columns=cols;b[0].items=Array.from({length:rows*cols},(_,i)=>String.fromCharCode(65+i));sel(1,Array.from({length:cols},(_,i)=>column(i)));sel(2,Array.from({length:rows},(_,i)=>row(i)));txt(1,pick(cfg.wordings));txt(3,"Colour the "+ord[c]+" column from the left.");sel(3,[column(c)]);sel(4,[column(cols-1)]);num(5,cols);num(6,rows);txt(8,"Find the square in the "+ord[r]+" row and "+ord[c]+" column.");sel(8,[[r*cols+c]])}
 if(id==="E"){const a=shuffle(cfg.objects).slice(0,5),name=i=>a[i][0];b[0].items=a.map(x=>x[1]);txt(1,"Which object is immediately to the left of the "+name(2)+"?");words(1,name(1),"the "+name(1));txt(2,"Which objects are to the right of the "+name(1)+"?");guide(2,a.slice(2).map(x=>x[0]).join(", "));words(3,name(0),"the "+name(0));txt(4,"Which object is two positions to the right of the "+name(1)+"?");words(4,name(3),"the "+name(3));txt(5,"Draw a circle to the left of the "+name(3)+", and a triangle to its right.");guide(5,"Circle anywhere left of "+name(3)+", triangle anywhere right.")}
 if(id==="F"){const a=n(1,9),z=pick(Array.from({length:9},(_,i)=>i+1).filter(v=>v!==a)),x=10*a+z,variant=n(0,2),y=variant===0?10*z+a:variant===1?10*a+pick(Array.from({length:10},(_,i)=>i).filter(v=>v!==z)):x,[context,sign]=pick(cfg.contexts);b[0].text="Imagine each number represents "+context+".";b[1].items=[sign+x,sign+y];words(1,variant===1?"no":"yes");words(2,x===y?"yes":"no");txt(3,x===y?"Are the amounts greater than one another, or equal?":"Which amount is greater?");if(x===y)words(3,"equal","same","the same","neither");else words(3,String(Math.max(x,y)),sign+Math.max(x,y));txt(4,"Explain how the positions of the digits determine the value of each number.");guide(4,x+" = "+Math.floor(x/10)+" tens and "+x%10+" ones; "+y+" = "+Math.floor(y/10)+" tens and "+y%10+" ones. A tens digit represents ten times its face value; an ones digit represents its face value.")}
 if(id==="G"){const size=10,groups=n(2,8),loose=n(1,9);b[0].count=size;b[0].labels=[size+" loose sticks","1 bundle"];txt(3,pick(cfg.wordings));txt(4,"You have "+groups+" bundles and "+loose+" loose sticks. How many individual sticks altogether?");num(4,groups*size+loose);guide(5,(groups-1)+" bundles and "+(size+loose)+" loose sticks. One bundle is exchanged for ten loose sticks, so the total remains "+(groups*size+loose)+".")}
 if(id==="application"){const a=n(1,9),z=pick(Array.from({length:9},(_,i)=>i+1).filter(v=>v!==a)),total=a*1000+z*10;b[0].items=[["Thousands",String(a)],["Hundreds","0"],["Tens",String(z)],["Ones","0"]];txt(2,pick(cfg.wordings).replace("{a}",a));num(2,a*1000);txt(3,"What is the value of the "+z+"?");num(3,z*10);num(5,a*100+z*10);txt(6,"What would happen if you moved the "+z+" one column to the left?");guide(6,z+" tens ("+z*10+") becomes "+z+" hundreds ("+z*100+"), ten times as much. With zero tens the number becomes "+(a*1000+z*100)+".");txt(8,"Represent "+total.toLocaleString("en-GB")+" using only hundreds and tens.");guide(8,a*10+" hundreds and "+z+" tens: "+(a*10)+" × 100 + "+z+" × 10 = "+total+". Accept equivalent representations.")}
 if(id==="transfer"){const [objects,context,box,bundle]=pick(cfg.contexts),boxes=n(2,9),loose=n(1,9),bundles=n(0,8),request=n(2,9)*10;b.splice(0,2,{type:"text",text:"In a "+context+", one "+bundle+" contains 10 "+objects+" and one "+box+" contains 10 "+bundle+"s. There are "+boxes+" "+box+(box==="box"?"es":"s")+", "+bundles+" "+bundle+"s and "+loose+" loose "+objects+"."});txt(1,"How many "+objects+" are there altogether?");num(1,100*boxes+10*bundles+loose);txt(2,"Can you supply "+request+" "+objects+" without opening a "+box+"?");words(2,bundles*10+loose>=request?"yes":"no");txt(3,"Open one "+box+". How many "+box+(box==="box"?"es":"s")+", "+bundle+"s and loose "+objects+" remain?");guide(3,(boxes-1)+" full "+box+" containers, "+(bundles+10)+" "+bundle+"s and "+loose+" loose "+objects+".");txt(4,"Does the total number of "+objects+" change?");words(4,"no");guide(5,"Each container represents a group of 100; each smaller group represents 10; the loose objects represent ones. Exchanging preserves the total.");}
 s.seed=String(seed);delete s.intro;return s
}
// Stable LCL links; the underlying section IDs remain unchanged for existing evidence.
export const conceptCode=(ref,id)=>id==="application"?"M.PV.H":id==="transfer"?"M.PV.H~transfer":/^[A-G]$/.test(id)?"M.PV."+id:id;
export function resolveCode(ref,code,registry){if(!code)return undefined;const c=String(code).trim().toUpperCase();return ref.sections.find(s=>s.code.toUpperCase()===c||s.id.toUpperCase()===c||conceptCode(ref,s.id).toUpperCase()===c)?.id??(registry?.concepts?.[c]?c:undefined)}
export function resolveSelection(ref,selection,registry){
 return [...new Set(String(selection??"").split(/[,+ ]+/).flatMap(code=>{const direct=resolveCode(ref,code,registry);if(direct)return [direct];const m=code.toUpperCase().match(/^(M\.[A-Z]+\.)([A-Z]{2,})$/);return m?[...m[2]].map(x=>resolveCode(ref,m[1]+x,registry)).filter(Boolean):[]}))];
}
// Rephrase only: never change quantities, objects, diagram or marking key.
export function questionWording(text,rotation=0){
 if(!rotation)return text;
 const original=text.trim(), lower=x=>x.charAt(0).toLowerCase()+x.slice(1);
 const rules=[
 [/^How many (.+) are there( now)?\?$/i, x=>["Count the "+x+".","What is the total number of "+x+"?"]],
 [/^How many (.+) can you see\?$/i, x=>["Count the "+x+" you can see.","What is the number of visible "+x+"?"]],
 [/^How many (.+)\?$/i, x=>["Work it out: how many "+x+"?","Give the number in answer to this: how many "+x+"?"]],
 [/^Which (.+)\?$/i, x=>["Identify which "+x+".","Can you tell me: which "+x+"?"]],
 [/^Circle (.+)\.$/i,x=>["Put a circle around "+x+".","Select "+x+" by circling."]],
 [/^Underline (.+)\.$/i,x=>["Put a line underneath "+x+".","Show "+x+" by underlining."]],
 [/^Colour (.+)\.$/i,x=>["Shade "+x+".","Fill in "+x+" with colour."]],
 [/^What (.+)\?$/i,x=>["Can you tell me: what "+x+"?","Work this out: what "+x+"?"]],
 [/^Explain (.+)\.$/i,x=>["Describe "+x+".","Give an explanation of "+x+"."]],
 ];
 for(const [pattern,variants] of rules){const m=original.match(pattern);if(m)return variants(m[1])[(rotation-1)%2]}
 return rotation%2?"Think about this: "+original:"In your own words, respond to this: "+original;
}
