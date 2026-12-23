import {validate,topics,tracker,report,reportText,RATINGS,toggleSelection} from "./model.mjs";
const $=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,handler,cls)=>{const b=node("button",text,cls);b.type="button";b.onclick=handler;return b};
let data,active="01",sessions={},recordAnswers=false,showVocabulary=false;
const authStatus=$("auth-status");
$("unlock").addEventListener("click",async()=>{
 $("unlock").disabled=true;authStatus.textContent="Checking device approval…";
 try{if(!window.AppDevice)throw Error("Shared approval client unavailable");const auth=AppDevice.client("maths-concepts-dictionary");await auth.requireApproval();const response=await auth.readResource("catalogue.json");if(!response.ok)throw Error("Private resource unavailable ("+response.status+")");data=validate(await response.json());$("gate").hidden=true;$("workspace").hidden=false;renderTopics();renderDetail()}
 catch(e){authStatus.textContent=e.message||"Unable to unlock";$("unlock").disabled=false}
});
$("search").addEventListener("input",renderTopics);
function renderTopics(){
 if(!data)return;const q=$("search").value.trim().toLowerCase(),nav=$("topics");nav.replaceChildren();
 for(const unit of data.units){const filtered=unit.topics.filter(t=>(t.id+" "+t.title+" "+t.concepts.map(id=>data.concepts[id].title).join(" ")).toLowerCase().includes(q));if(!filtered.length)continue;nav.append(node("h3",unit.id+" · "+unit.title));for(const t of filtered){const b=button(t.id+" · "+t.title,()=>{active=t.id;renderTopics();renderDetail()});b.setAttribute("aria-current",String(t.id===active));nav.append(b)}}
}
function selectionWidget(b,section,state){
 const wrap=node("div",undefined,"widget");if(b.instruction)wrap.append(node("p",b.instruction,"muted"));
 const modes=node("div",undefined,"mode-row"),group=node("div",undefined,b.type==="grid"?"letter-grid":"select-strip "+(b.variant??""));if(b.type==="grid")group.style.setProperty("--columns",b.columns);
 let mode=state.modes[section.id+"-"+b.modes[0].prompt]??0;const buttons=[], modeButtons=[];
 const getKey=()=>section.prompts[b.modes[mode].prompt-1].id;
 function refresh(){
  const chosen=state.visuals[getKey()]??[];
  buttons.forEach((el,i)=>{const yes=chosen.includes(i);el.setAttribute("aria-pressed",yes);el.classList.toggle("selected",yes);el.dataset.mark=b.modes[mode].mark});
  modeButtons.forEach((el,i)=>el.setAttribute("aria-pressed",i===mode));
 }
 if(b.modes.length>1){modes.append(node("span","Select task:","muted"));b.modes.forEach((m,i)=>{const label="Q"+m.prompt+(b.type==="grid"?"":" · "+(m.mark==="underline"?"Underline":"Circle"));const btn=button(label,()=>{mode=i;state.modes[section.id+"-"+b.modes[0].prompt]=i;refresh()},"mode");modeButtons.push(btn);modes.append(btn)});wrap.append(modes)}
 b.items.forEach((item,i)=>{const btn=button(item,()=>{const k=getKey();state.visuals[k]=toggleSelection(state.visuals[k]??[],i);refresh()},"tile");btn.setAttribute("aria-label",item+" (item "+(i+1)+")");buttons.push(btn);group.append(btn)});
 wrap.append(group,button("Reset",()=>{state.visuals[getKey()]=[];refresh()},"quiet reset"));refresh();return wrap;
}
function drawingWidget(b,section,state){
 const wrap=node("div",undefined,"widget"),stage=node("div",undefined,"drawing-stage"),icons=node("div",undefined,"object-line");b.items.forEach(item=>icons.append(node("span",item)));stage.append(icons);
 const canvas=node("canvas");canvas.width=1000;canvas.height=250;canvas.setAttribute("aria-label","Draw the circle and triangle here");stage.append(canvas);wrap.append(stage);
 const ctx=canvas.getContext("2d"),key=section.prompts[b.prompt-1].id;let paths=state.visuals[key]??(state.visuals[key]=[]),current=null;
 const redraw=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);ctx.strokeStyle="#76b6ef";ctx.lineWidth=5;ctx.lineJoin="round";ctx.lineCap="round";for(const path of paths){if(path.length<2)continue;ctx.beginPath();path.forEach(([x,y],i)=>i?ctx.lineTo(x*canvas.width,y*canvas.height):ctx.moveTo(x*canvas.width,y*canvas.height));ctx.stroke()}};
 const point=e=>{const rect=canvas.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width)),Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height))]};
 canvas.addEventListener("pointerdown",e=>{canvas.setPointerCapture(e.pointerId);current=[point(e)];paths.push(current);redraw()});
 canvas.addEventListener("pointermove",e=>{if(current){current.push(point(e));redraw()}});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,()=>{current=null});
 wrap.append(button("Reset drawing",()=>{paths.length=0;redraw()},"quiet reset"));redraw();return wrap;
}
function renderBlock(b,section,state){
 if(b.type==="select"||b.type==="grid")return selectionWidget(b,section,state);
 if(b.type==="drawing")return drawingWidget(b,section,state);
 if(b.type==="text")return node("p",b.text);
 if(b.type==="symbols"||b.type==="amounts"){const el=node("div",undefined,b.type==="symbols"?"symbol-line":"amounts");b.items.forEach(s=>el.append(node("span",s)));return el}
 if(b.type==="scatter"){const w=node("div",undefined,"scatter");for(const [x,y] of b.points){const dot=node("span",undefined,"dot");dot.style.left=x+"%";dot.style.top=y+"%";w.append(dot)}w.setAttribute("role","img");w.setAttribute("aria-label","Scattered blue circles");return w}
 if(b.type==="sticks"){const el=node("div",undefined,"exchange");b.labels.forEach((label,i)=>{const side=node("div",undefined,"stick-side"),sticks=node("div",undefined,"sticks "+(i?"bundle":"loose"));for(let j=0;j<b.count;j++)sticks.append(node("span"));if(i)sticks.append(node("div",undefined,"band"));side.append(sticks,node("p",label));el.append(side);if(!i)el.append(node("span","→","arrow"))});return el}
 if(b.type==="placevalue"){const el=node("div",undefined,"placevalue");for(const [name,value] of b.items){const cell=node("div",undefined,"placecell");cell.append(node("span",name),node("strong",value));el.append(cell)}return el}
 if(b.type==="photoRows"){const el=node("div",undefined,"photo-rows");el.append(node("h4",b.title));for(const item of b.items){const row=node("div",undefined,"photo-row"),img=node("img");img.src=item.image;img.alt=item.title;const desc=node("div");desc.append(node("strong",item.title),node("p",item.description));row.append(img,desc);el.append(row)}return el}
 if(b.type==="questions"){const list=node(b.style==="bullets"?"ul":"ol",undefined,"questions");if(b.style!=="bullets")list.start=b.start;for(let i=b.start;i<=b.end;i++){const p=section.prompts[i-1],li=node("li",p.text);if(recordAnswers){const label=node("label","Record response","answer-label"),area=node("textarea");area.id="answer-"+p.id;label.htmlFor=area.id;area.value=state.answers[p.id]??"";area.addEventListener("input",()=>{state.answers[p.id]=area.value});li.append(label,area)}list.append(li)}return list}
 throw Error("Unknown block");
}
function renderDetail(){
 const out=$("detail"),t=topics(data).find(t=>t.id===active);out.replaceChildren(node("small",t.unit+" · "+t.unitTitle),node("h2",t.id+" · "+t.title));
 if(!t.assessmentId){out.append(node("p","Not authored yet. This topic is reserved using the booklet’s exact numbering.","alert"));return}
 const ref=data.assessments[t.assessmentId],s=sessions[ref.id]??(sessions[ref.id]={ratings:{},answers:{},visuals:{},modes:{}});
 const stages=node("ol",undefined,"stages");ref.stages.forEach((stage,i)=>{const li=node("li");li.append(node("strong",stage+" — "),document.createTextNode(ref.stageDescriptions[i]));stages.append(li)});
 const overview=node("details",undefined,"parent-note");overview.append(node("summary","About this assessment"));for(const note of ref.openingNotes??[])overview.append(node("p",note));out.append(overview,node("h3","Prerequisite understanding check"),stages,node("p",ref.intro));
 const heading=node("h3",ref.headings[0]);out.append(heading);
 const vocab=node("details",undefined,"vocabulary");vocab.open=showVocabulary;vocab.addEventListener("toggle",()=>showVocabulary=vocab.open);vocab.append(node("summary","Child-friendly definitions · keep closed during cold assessment"),node("p",ref.vocabularyIntro));
 const table=node("table"),head=node("thead"),tr=node("tr");for(const txt of ["Concept","Child-friendly definition"]){const th=node("th",txt);th.scope="col";tr.append(th)}head.append(tr);table.append(head);const tbody=node("tbody");for(const id of ref.vocabularyIds){const row=node("tr");row.append(node("th",data.concepts[id].title),node("td",data.concepts[id].definition));tbody.append(row)}table.append(tbody);vocab.append(table,node("p",ref.vocabularyOutro));out.append(vocab);
 out.append(node("h3",ref.headings[1]),node("p",ref.diagnosticIntro));
 const toolbar=node("div",undefined,"toolbar"),toggle=node("input");toggle.type="checkbox";toggle.id="record-answers";toggle.checked=recordAnswers;toggle.onchange=()=>{recordAnswers=toggle.checked;renderDetail();$("record-answers").focus()};const lab=node("label","Record written responses");lab.htmlFor=toggle.id;toolbar.append(toggle,lab);out.append(toolbar);
 for(const section of ref.sections){if(section.id==="application"||section.id==="transfer")out.append(node("h3",ref.headings[section.id==="application"?2:3]),node("p",section.intro));const card=node("section",undefined,"test-card");card.id="section-"+section.id;if(section.id.length===1)card.append(node("h4",section.title));for(const block of section.blocks)card.append(renderBlock(block,section,s));out.append(card);if(section.parentNote){const note=node("details",undefined,"parent-note");note.append(node("summary","Parent guidance"),node("p",section.parentNote));out.append(note)}}
 out.append(node("h3",ref.headings[4]));
 const track=node("section",undefined,"test-card tracker");track.append(node("h3","Prerequisite assessment tracker"),node("p",ref.trackerIntro,"muted"));
 const legend=node("div",undefined,"legend");ref.ratings.forEach((r,i)=>legend.append(node("span",i+" — "+r,"rating-"+i)));track.append(legend);
 const metrics=node("div",undefined,"metrics"),assessed=node("div",undefined,"metric"),independent=node("div",undefined,"metric independent");metrics.append(assessed,independent);
 function update(){const score=tracker(ref.trackerRows.map(r=>r.id),s.ratings);assessed.replaceChildren(node("span","Concepts assessed"),node("strong",score.assessed+"/"+score.total));independent.replaceChildren(node("span","Independently understood"),node("strong",score.independent+"/"+score.total))}
 for(const row of ref.trackerRows){const div=node("div",undefined,"tracker-row"),title=node("span",row.label),controls=node("div",undefined,"ratings");controls.setAttribute("role","group");controls.setAttribute("aria-label",row.label);const bs=[];function refresh(){bs.forEach((b,i)=>b.setAttribute("aria-pressed",String(s.ratings[row.id]===i)));update()}for(let i=0;i<4;i++){const b=button(String(i),()=>{if(s.ratings[row.id]===i)delete s.ratings[row.id];else s.ratings[row.id]=i;refresh()},"rate rating-"+i);b.setAttribute("aria-label",row.label+" — "+i+" "+RATINGS[i]);bs.push(b);controls.append(b)}div.append(title,controls);track.append(div);refresh()}
 track.append(metrics);const status=node("p","","muted"),copy=button("Copy assessment results",async()=>{const content=reportText(report(data,ref.id,s.ratings,s.answers,s.visuals));try{await navigator.clipboard.writeText(content);status.textContent="Assessment results copied."}catch{const area=node("textarea");area.value=content;status.replaceChildren(node("span","Select and copy the results below."),area);area.select()}},"copy");track.append(copy,status);out.append(track,node("small","Assessment data stays in this open page. Copy results before closing. Retest after 1, 7 and 30 days using fresh questions; this baseline does not demonstrate retention."));
 out.append(node("h3",ref.headings[5]),node("p","I would introduce this structure for all 45 topics."));const roadmap=node("table"),roadbody=node("tbody");for(const row of ref.bookletStages){const tr=node("tr");tr.append(node("th",row.stage),node("td",row.purpose));roadbody.append(tr)}roadmap.append(roadbody);out.append(roadmap);for(const note of ref.closingNotes??[])out.append(node("p",note));
}
