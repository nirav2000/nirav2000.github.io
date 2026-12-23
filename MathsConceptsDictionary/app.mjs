import {validate,topics,tracker,RATINGS,toggleSelection,checkQuestion,testFor,reviewSchedule,sectionEvidence} from "./model.mjs";
import {connectEvidence,signInEvidence} from "./evidence.mjs?v=0.2.1";
const $=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,handler,cls)=>{const b=node("button",text,cls);b.type="button";b.onclick=handler;return b};
let data,ref,active="01",mode="topic",testId=null,day=0,sessions={},connection,entries=[],syncing=false;
const authStatus=$("auth-status");
function setNav(open){$("navigation-panel").hidden=!open;$("page-layout").classList.toggle("nav-closed",!open);$("toggle-nav").setAttribute("aria-expanded",String(open));$("toggle-nav").textContent=open?"× Hide topic / concept panel":"☰ Find a topic or concept";if(open)$("search").focus()}
$("toggle-nav").onclick=()=>setNav($("navigation-panel").hidden);
window.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("navigation-panel").hidden){setNav(false);$("toggle-nav").focus()}});
function navigate(t,section=null,d=0){setNav(false);active=t;testId=section;day=d;location.hash=section?"test="+encodeURIComponent(section)+"&day="+d+"&topic="+t:"topic="+t;renderTopics();renderDetail()}
function readHash(){const params=new URLSearchParams(location.hash.slice(1));active=topics(data).some(t=>t.id===params.get("topic"))?params.get("topic"):"01";testId=ref.sections.some(s=>s.id===params.get("test"))?params.get("test"):null;day=[1,7,30].includes(+params.get("day"))?+params.get("day"):0;if(testId)mode="test"}
$("unlock").onclick=async()=>{ $("unlock").disabled=true;authStatus.textContent="Checking device approval…";try{const auth=AppDevice.client("maths-concepts-dictionary");await auth.requireApproval();const response=await auth.readResource("catalogue.json");if(!response.ok)throw Error("Private resource unavailable ("+response.status+")");data=validate(await response.json());ref=Object.values(data.assessments)[0];readHash();$("gate").hidden=true;$("workspace").hidden=false;renderTopics();renderDetail();sync().then(()=>renderDetail())}catch(e){authStatus.textContent=e.message;$("unlock").disabled=false}};
window.addEventListener("hashchange",()=>{if(data){setNav(false);readHash();renderTopics();renderDetail()}});
$("search").oninput=renderTopics;
$("by-topic").onclick=()=>{mode="topic";renderTopics()};
$("by-test").onclick=()=>{mode="test";renderTopics()};
function renderTopics(){if(!data)return;const q=$("search").value.trim().toLowerCase(),nav=$("topics");nav.replaceChildren();$("by-topic").setAttribute("aria-pressed",mode==="topic");$("by-test").setAttribute("aria-pressed",mode==="test");
 if(mode==="test"){for(const s of ref.sections.filter(s=>(s.title+" "+s.trackerIds.join(" ")).toLowerCase().includes(q))){const b=button(s.title,()=>navigate(active,s.id));b.setAttribute("aria-current",s.id===testId);nav.append(b)}return}
 for(const unit of data.units){const filtered=unit.topics.filter(t=>(t.id+" "+t.title+" "+t.concepts.map(id=>data.concepts[id].title).join(" ")).toLowerCase().includes(q));if(!filtered.length)continue;nav.append(node("h3",unit.id+" · "+unit.title));for(const t of filtered){const b=button(t.id+" · "+t.title,()=>navigate(t.id));b.setAttribute("aria-current",String(t.id===active));nav.append(b)}}}
function showSignIn(open){$("signin-panel").hidden=!open;$("show-signin").setAttribute("aria-expanded",String(open))}
$("show-signin").onclick=()=>showSignIn($("signin-panel").hidden);
$("hide-signin").onclick=()=>showSignIn(false);
async function sync(){if(syncing)return false;syncing=true;$("connect").disabled=true;$("cloud-status").textContent="Connecting and syncing…";try{connection??=await connectEvidence(data.learnerId);const result=await connection.sync();entries=connection.store.getEntries();$("cloud-status").textContent="Firebase synced · "+result.total+" evidence records · "+new Date().toLocaleTimeString();$("show-signin").hidden=true;showSignIn(false);return true}catch(e){$("cloud-status").textContent="Not confirmed in Firebase: "+e.message;$("show-signin").hidden=false;if(e.code==="parent-sign-in-required")showSignIn(true);return false}finally{syncing=false;$("connect").disabled=false}}
$("connect").onclick=async()=>{connection=undefined;await sync();renderDetail()};
async function parentSignIn(method,credentials){const status=$("signin-status"),controls=$("signin-panel").querySelectorAll("button,input");for(const c of controls)c.disabled=true;status.textContent="Signing in to parent Firebase account…";try{await signInEvidence(method,credentials);connection=undefined;status.textContent="Parent account verified. Syncing…";if(await sync()){status.textContent="";renderDetail()}else{status.textContent="Parent account sign-in completed; Firebase sync still needs attention."}}catch(e){status.textContent=e.message||"Sign-in failed."}finally{for(const c of controls)c.disabled=false;$("parent-password").value=""}}
$("passkey-signin").onclick=()=>parentSignIn("passkey");
$("google-signin").onclick=()=>parentSignIn("google");
$("password-form").onsubmit=e=>{e.preventDefault();parentSignIn("password",{email:$("parent-email").value.trim(),password:$("parent-password").value})};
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
 b.items.forEach((item,i)=>{const btn=button(item,()=>{const k=getKey();if(k in state.grades)return;state.visuals[k]=toggleSelection(state.visuals[k]??[],i);refresh()},"tile");btn.setAttribute("aria-label",item+" (item "+(i+1)+")");buttons.push(btn);group.append(btn)});
 wrap.append(group,button("Reset",()=>{if(!(getKey() in state.grades)){state.visuals[getKey()]=[];refresh()}},"quiet reset"));refresh();return wrap;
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
 if(b.type==="questions"){const list=node(b.style==="bullets"?"ul":"ol",undefined,"questions");if(b.style!=="bullets")list.start=b.start;for(let i=b.start;i<=b.end;i++)list.append(questionRow(section.prompts[i-1],state));return list}
 throw Error("Unknown block");
}
const SUPPORT=[["unknown","Assistance not recorded","?"],["none","Independent","0"],["small-prompt","Small prompt","1"],["substantial-hint","Substantial hint","2"],["worked-example","Worked example","3"]];
function questionRow(p,state){
 const li=node("li",undefined,"question-row"),line=node("div",undefined,"question-line"),prompt=node("div",p.text,"prompt"),controls=node("div",undefined,"inline-controls"),c=p.check;
 const visual=c.kind.startsWith("selection")||p.id==="E-5";let input;
 line.append(prompt,controls);li.append(line);
 const parentLinks=node("div",undefined,"parent-links");
 if(!visual){input=node(c.kind==="parent"?"textarea":"input");input.id="answer-"+p.id;input.setAttribute("aria-label","Answer: "+p.text);input.placeholder=c.kind==="parent"?"Record response or oral explanation":"Answer";input.value=state.answers[p.id]??"";input.oninput=()=>state.answers[p.id]=input.value;if(c.kind==="number")input.inputMode="decimal";
  if(c.kind==="parent"){const response=node("details",undefined,"compact-disclosure");response.append(node("summary","Record response"),input);parentLinks.append(response)}else{input.className="short-answer";controls.append(input)}
 }
 const status=node("span",undefined,"answer-status");status.setAttribute("role","status");
 const assistance=button("?",()=>{const open=sliderBox.hidden;li.closest(".questions")?.querySelectorAll(".assistance-slider:not([hidden])").forEach(x=>{if(x!==sliderBox){x.hidden=true;x.parentElement.querySelector(".assistance-circle").setAttribute("aria-expanded","false")}});sliderBox.hidden=!open;assistance.setAttribute("aria-expanded",String(open));if(open)slider.focus()},"assistance-circle");
 assistance.setAttribute("aria-controls","support-"+p.id);assistance.setAttribute("aria-expanded","false");
 const sliderBox=node("div",undefined,"assistance-slider"),slider=node("input"),value=node("output"),ticks=node("div",undefined,"assistance-ticks");sliderBox.id="support-"+p.id;sliderBox.hidden=true;slider.type="range";slider.min="0";slider.max="4";slider.step="1";slider.setAttribute("aria-label","Assistance level: "+p.text);slider.value=String(Math.max(0,SUPPORT.findIndex(x=>x[0]===(state.support[p.id]??"unknown"))));
 const refreshSupport=()=>{const [code,label,symbol]=SUPPORT[Number(slider.value)];assistance.textContent=symbol;assistance.dataset.support=code;assistance.title=label;assistance.setAttribute("aria-label","Assistance: "+label+" — "+p.text);slider.setAttribute("aria-valuetext",label);value.textContent=label};
 slider.oninput=()=>{state.support[p.id]=SUPPORT[Number(slider.value)][0];refreshSupport()};for(const [i,[code,label,symbol]] of SUPPORT.entries()){const tick=button(symbol,()=>{slider.value=String(i);slider.oninput()},"assistance-tick");tick.title=label;tick.setAttribute("aria-label",label);ticks.append(tick)}
 const close=button("Done",()=>{sliderBox.hidden=true;assistance.setAttribute("aria-expanded","false");assistance.focus()},"quiet");sliderBox.append(value,slider,ticks,close);
 function grade(ok){if(p.id in state.grades)return;state.grades[p.id]=ok;state.support[p.id]??="unknown";refresh();updateProgress()}
 function refresh(){const marked=p.id in state.grades;if(input)input.disabled=c.kind==="parent"?!!state.saved:marked;for(const b of controls.querySelectorAll("button:not(.assistance-circle)"))b.disabled=marked;assistance.disabled=!!state.saved;slider.disabled=!!state.saved;for(const b of ticks.querySelectorAll("button"))b.disabled=!!state.saved;status.textContent=marked?(state.grades[p.id]?"Correct":"Not yet correct"):"";status.className="answer-status "+(marked?(state.grades[p.id]?"correct":"incorrect"):"");refreshSupport()}
 if(c.kind==="parent"){const guide=node("details",undefined,"compact-disclosure");guide.append(node("summary","Parent marking guidance"),node("p",c.guidance||"Judge the explanation or demonstrated understanding; do not give the answer before assessment."));parentLinks.append(guide);controls.append(button("Correct",()=>grade(true),"quiet mark-button"),button("Not yet",()=>grade(false),"quiet mark-button"))}
 else{const check=button("Check",()=>{const result=checkQuestion(p,state.answers[p.id],state.visuals[p.id]);if(result===null){status.textContent="Enter an answer or make a selection first.";return}grade(result)},"check-button");controls.append(check);if(input)input.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();check.click()}}}
 controls.append(assistance);li.append(sliderBox);if(parentLinks.childNodes.length)li.append(parentLinks);li.append(status);refresh();return li
}
let updateProgress=()=>{};
function ratingsFor(section,state){const box=node("section",undefined,"test-card tracker");box.append(node("h3","Prerequisite assessment tracker"),node("p",ref.trackerIntro,"muted"));const legend=node("div",undefined,"legend");RATINGS.forEach((r,i)=>legend.append(node("span",i+" — "+r,"rating-"+i)));box.append(legend);
 for(const row of ref.trackerRows.filter(r=>section.trackerIds.includes(r.id))){const div=node("div",undefined,"tracker-row"),controls=node("div",undefined,"ratings");controls.setAttribute("role","group");controls.setAttribute("aria-label",row.label);div.append(node("span",row.label),controls);const bs=[];const refresh=()=>bs.forEach((b,i)=>{b.setAttribute("aria-pressed",String(state.ratings[row.id]===i));b.disabled=state.saved});for(let i=0;i<4;i++){const b=button(String(i),()=>{if(state.ratings[row.id]===i)delete state.ratings[row.id];else state.ratings[row.id]=i;refresh();updateProgress()},"rate rating-"+i);b.setAttribute("aria-label",row.label+" — "+i+" "+RATINGS[i]);bs.push(b);controls.append(b)}refresh();box.append(div)}return box}
function vocabulary(){const box=node("details",undefined,"vocabulary");box.append(node("summary","Child-friendly definitions · keep closed during cold assessment"));const table=node("table"),body=node("tbody");for(const id of ref.vocabularyIds){const tr=node("tr");tr.append(node("th",data.concepts[id].title),node("td",data.concepts[id].definition));body.append(tr)}table.append(body);box.append(table);return box}
function topicTracker(){const box=node("section",undefined,"test-card tracker"),ratings={};for(const e of [...entries].sort((a,b)=>new Date(a.at)-new Date(b.at))){if(e.source?.kind==="dictionary-rating"){const parts=e.source.ref.split(":");ratings[parts[2]]=Number(parts[3])}}const t=tracker(ref.trackerRows.map(r=>r.id),ratings);box.append(node("h3","Prerequisite assessment tracker"),node("p","Concepts assessed: "+t.assessed+"/14 · Independently understood: "+t.independent+"/14","muted"));for(const r of ref.trackerRows){const row=node("div",undefined,"tracker-row");row.append(node("span",r.label),node("span",r.id in ratings?ratings[r.id]+" — "+RATINGS[ratings[r.id]]:"Not assessed",r.id in ratings?"rating-"+ratings[r.id]:"muted"));box.append(row)}return box}
function renderDetail(){
 const out=$("detail"),t=topics(data).find(t=>t.id===active);out.replaceChildren();updateProgress=()=>{};
 if(!testId){out.append(node("small",t.unit+" · "+t.unitTitle),node("h2",t.id+" · "+t.title));if(!t.testRefs?.length){out.append(node("p","Not authored yet. This topic is reserved using the booklet’s exact numbering.","alert"));return}
 out.append(node("p",ref.diagnosticIntro),vocabulary(),node("h3","Prerequisite tests"));for(const id of t.testRefs){const section=testFor(ref,id),b=button(section.title,()=>navigate(t.id,id),"test-link");out.append(b)}out.append(topicTracker());return}
 const section=testFor(ref,testId,day),baseline=testFor(ref,testId),schedule=reviewSchedule(entries,testId),item=schedule.items.find(x=>x.day===day),preview=day>0&&(!connection||item.status!=="Available");
 out.append(button("← Topic overview",()=>navigate(active),"quiet"),node("h2",baseline.title));
 const bar=node("section",undefined,"test-card review");bar.append(node("h3","Assessment and retention"),node("p",schedule.anchor?"Teaching recorded: "+schedule.anchor:"Record the date after teaching to start the retest schedule.","muted"));
 const nav=node("div",undefined,"review-tabs");const base=button("Original assessment",()=>navigate(active,testId,0),"quiet");base.setAttribute("aria-pressed",day===0);nav.append(base);for(const i of schedule.items){const b=button("Day "+i.day+" · "+i.status+(i.due?" · "+i.due:""),()=>navigate(active,testId,i.day),"quiet");b.setAttribute("aria-pressed",day===i.day);nav.append(b)}bar.append(nav);
 const mark=button("Mark taught today / start schedule",async()=>{if(!connection){await sync();if(!connection)return}if(schedule.anchor&&!confirm("Start a new teaching cycle? Previous evidence will be retained."))return;const at=new Date().toISOString();connection.store.ingest([{id:crypto.randomUUID(),concept:"maths:dictionary:"+testId,phase:"practice",at,updatedAt:at,source:{kind:"dictionary-teaching",ref:testId}}]);entries=connection.store.getEntries();await sync();renderDetail()},"quiet");bar.append(mark);out.append(bar);const history=entries.filter(e=>e.source?.kind==="dictionary-question"&&e.source.ref.startsWith(testId+":"));if(history.length){const h=node("details",undefined,"parent-note");h.append(node("summary","Saved evidence history · "+history.length+" question outcomes"));for(const e of history.slice().sort((a,b)=>new Date(b.at)-new Date(a.at))){const [,d,q]=e.source.ref.split(":");h.append(node("p",new Date(e.at).toLocaleDateString("en-GB")+" · "+(d==="0"?"Original":"Day "+d)+" · "+q+" · "+(e.score?.correct===1?"Correct":"Not yet")+" · "+e.support))}out.append(h)}
 if(preview)out.append(node("p","Parent preview only — do not show this form to the learner before its scheduled date. Preview answers are not saved as delayed evidence.","alert"));
 const key=testId+":"+day+":"+(day?(preview&&item.status!=="Completed"?"preview":schedule.anchor):"baseline"),state=sessions[key]??(sessions[key]={id:crypto.randomUUID(),answers:{},visuals:{},modes:{},ratings:{},grades:{},support:{}});
 const card=node("section",undefined,"test-card");card.id="section-"+testId;if(section.intro)card.append(node("p",section.intro));for(const b of section.blocks)card.append(renderBlock(b,section,state));out.append(card);
 if(section.parentNote){const note=node("details",undefined,"parent-note");note.append(node("summary","Parent guidance"),node("p",section.parentNote));out.append(note)}
 const parent=ratingsFor(section,state);out.append(parent);
 if(testId==="transfer"){const lab=node("label"),cb=node("input");cb.type="checkbox";cb.checked=!!state.novel;cb.disabled=state.saved;cb.onchange=()=>state.novel=cb.checked;lab.append(cb,document.createTextNode(" This situation was unfamiliar and not previously practised."));parent.append(lab)}
 const progress=node("p",undefined,"muted"),save=button("Save section result to Firebase",async()=>{save.disabled=true;if(state.saved)return;if(!connection&&!(await sync())){save.disabled=false;return}
 const latest=reviewSchedule(entries,testId);if(day&&latest.items.find(x=>x.day===day).status!=="Available"){progress.textContent="This review is not available for evidence.";return}
 try{connection.store.ingest(sectionEvidence(section,state,day,latest.anchor));state.saved=true;entries=connection.store.getEntries();await sync();renderDetail()}catch(e){progress.textContent=e.message;save.disabled=false}});
 updateProgress=()=>{const n=Object.keys(state.grades).length,r=Object.keys(state.ratings).length;progress.textContent=state.saved?"Recorded locally to shared evidence. See Firebase sync status above.":n+"/"+section.prompts.length+" questions marked · "+r+"/"+section.trackerIds.length+" parent ratings";save.disabled=state.saved||preview||n!==section.prompts.length||r!==section.trackerIds.length};parent.append(progress,save);
 parent.append(button("Copy assessment results",async()=>{const content=JSON.stringify({test:testId,day,answers:state.answers,visuals:state.visuals,grades:state.grades,support:state.support,ratings:state.ratings},null,2);try{await navigator.clipboard.writeText(content);progress.textContent="Assessment results copied."}catch{const a=node("textarea");a.value=content;parent.append(a);a.select()}},"quiet"));
 if(preview)parent.append(button("Reset preview",()=>{delete sessions[key];renderDetail()},"quiet"));
 
 parent.append(node("p","Only marked outcomes, support, parent ratings and dates sync. Written answers and drawings remain in this open session; copy them if needed.","muted"));updateProgress();
}
