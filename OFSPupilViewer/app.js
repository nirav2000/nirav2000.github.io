(function mount(){
 "use strict";
 const M=window.OFSModel, $=id=>document.getElementById(id), el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const API="https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor";
 const CLOUD="https://ofs-private-archive.nirav2000-github.workers.dev/snapshot",SIZE=3047102,HASH="d4828bf4c7960c1655b89553c742ff298e763315ebf721dfa426187cf48881a5";
 let original=null,originalVerified=false,cloudBusy=false,cloudSaved=false,requestController=null;
 function cloudState(label,message){$("cloudState").textContent=label;$("cloudMessage").textContent=message;}
 function controls(){$("saveCloud").disabled=!active||cloudBusy||!originalVerified||!original||cloudSaved;$("loadCloud").disabled=!active||cloudBusy;}
 function cancelRequest(){requestController?.abort();requestController=null;cloudBusy=false;}
 async function fingerprint(bytes){if(bytes.byteLength!==SIZE)return false;const hex=[...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(b=>b.toString(16).padStart(2,"0")).join("");return hex===HASH;}
 function showData(parsed,source,bytes){
   if(data&&data!==parsed){scoreRows=[];$("scoreStatus").textContent="Assessment scores cleared when the report archive changed. Import the matching assessment file again.";}
   closeDetail();data=parsed;const years=[...new Set(data.pupils.flatMap(p=>p.records.map(r=>r.academic)).filter(Boolean))].sort();
   $("academic").replaceChildren(new Option("All cohorts","all"));for(const y of years)$("academic").append(new Option(y,y));
   $("status").textContent="Loaded from "+source+" · "+(bytes/1024/1024).toFixed(2)+" MiB · "+fmt(data.pupils.length)+" pupils.";
   $("dataArea").hidden=false;limit=30;render();
 }
 async function cloudRequest(method,body,signal){
   return fetch(CLOUD,{method,headers:{...auth.authHeaders(),...(method==="PUT"?{"Content-Type":"application/json"}:{})},...(body?{body}:{}),signal,cache:"no-store",redirect:"error",credentials:"omit"});
 }
 async function loadCloud(){
   if(!active||cloudBusy)return;
   const token=++epoch;cancelRequest();const controller=new AbortController();requestController=controller;cloudBusy=true;controls();
   cloudState("Checking cloud","Looking for the saved private archive…");
   try{
     const r=await cloudRequest("GET",null,controller.signal);if(token!==epoch||!active)return;
     if(r.status===401){lock("Passkey session expired. Sign in again.");return;}
     if(r.status===404){cloudSaved=false;cloudState("Not uploaded","Choose the original JSON, then select Save to private cloud.");return;}
     if(!r.ok)throw Error("Cloud returned HTTP "+r.status);
     const bytes=await r.arrayBuffer();if(!(await fingerprint(bytes)))throw Error("Saved archive fingerprint mismatch.");
     if(token!==epoch||!active)return;
     const parsed=M.parse(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)));
     original=null;originalVerified=false;cloudSaved=true;showData(parsed,"private cloud",bytes.byteLength);cloudState("Synced","Verified private archive loaded automatically. No further upload needed.");
   }catch(e){if(token===epoch&&active){cloudSaved=false;cloudState("Cloud unavailable","Could not load the cloud archive: "+e.message+". Local file import is still available.");}}
   finally{if(token===epoch){cloudBusy=false;requestController=null;controls();}}
 }
 async function saveCloud(){
   if(!active||cloudBusy||!original||!originalVerified||cloudSaved)return;
   if(!confirm("Save this original school-report export to your private Cloudflare account? Confirm that you are authorised to retain these records."))return;
   const token=++epoch,bytes=original;cancelRequest();const controller=new AbortController();requestController=controller;cloudBusy=true;controls();cloudState("Uploading","Uploading the original and checking its saved SHA-256 fingerprint…");
   try{
     if(!(await verified())){if(token===epoch)lock("Sign in again before saving.");return;}
     if(token!==epoch||!active)return;
     const r=await cloudRequest("PUT",bytes,controller.signal);if(token!==epoch||!active)return;
     if(r.status===401){lock("Passkey session expired. Sign in again.");return;}
     if(!r.ok)throw Error("Cloud returned HTTP "+r.status);
     const result=await r.json();if(token!==epoch||!active)return;
     if(result.ok!==true||result.verified!==true||result.sha256!==HASH)throw Error("Cloud did not confirm full read-back integrity.");
     cloudSaved=true;original=null;originalVerified=false;cloudState("Synced","Saved and verified in private Cloudflare storage. Sign in on another device to load automatically.");$("status").textContent="Saved to private cloud · original fingerprint verified.";
   }catch(e){if(token===epoch&&active)cloudState("Not saved","Upload not confirmed: "+e.message+". Your local view remains available; you can retry.");}
   finally{if(token===epoch){cloudBusy=false;requestController=null;controls();}}
 }
 let auth=window.AppsPasskeyAuth?.create({baseUrl:API,sessionStoreKey:"app-monitor.admin-session.v2"}),data=null,active=false,view="compare",limit=30,selected=new Set(["number","recall","explain","support"]),question="supportIndependent",epoch=0;
 const themeLabel=id=>M.themes.find(x=>x.id===id)?.label||id;
 const yearLabel=y=>y===null?"Unclear year":y===0?"Reception":"Year "+y;
 const pupilLabel=p=>$("names").checked?p.name:p.id;
 const fmt=n=>Number(n).toLocaleString("en-GB");
 const filter=()=>({year:$("year").value,term:$("term").value,academic:$("academic").value,query:$("query").value});
 function erase(){epoch++;cancelRequest();original=null;originalVerified=false;cloudSaved=false;data=null;$("import").value="";$("dataArea").hidden=true;$("names").checked=true;scoreRows=[];$("scoreImport").value="";$("scoreRef").value="";$("scoreStatus").textContent="No assessment scores imported. The original archive has no CAT4, PTM or PTE numerical scores.";closeDetail();for(const id of ["metrics","matches","reports","questionResults","frequencies","compareSummary","questionText","shown","coverageChart","scoreSummary","scoreDistribution"])$(id).replaceChildren();for(const id of ["query","pupilQuery","cat","ptm","pte"])$(id).value="";$("academic").replaceChildren(new Option("All cohorts","all"));$("status").textContent="Choose your original OFS export.";controls();}
 function lock(msg){active=false;erase();$("workspace").hidden=true;$("gate").hidden=false;$("authState").textContent="Locked";$("authMessage").textContent=msg||"";}
 function unlock(){active=true;$("workspace").hidden=false;$("gate").hidden=true;$("authState").textContent="Passkey verified";controls();void loadCloud();}
 async function verified(){if(!auth)return false;try{const s=await auth.validateSession();return s?.method==="passkey";}catch{return false;}}
 async function recheck(){if(active&&!(await verified()))lock("Session expired or could not be verified. Reopen the export after signing in.");}
 $("login").onclick=async()=>{if(!auth)return lock("Shared passkey library unavailable.");$("login").disabled=true;try{await auth.passkeyLogin();if(!(await verified()))throw Error("A server-verified passkey session is required.");unlock();}catch(e){lock("Sign-in failed. "+String(e.message||e));}finally{$("login").disabled=false;}};
 $("logout").onclick=async()=>{lock("Signed out.");try{await auth?.logout();}catch{auth?.clearCached();}};
 $("saveCloud").onclick=saveCloud;
 $("loadCloud").onclick=loadCloud;
 $("clear").onclick=()=>{erase();cloudState("View cleared","Cloud copy, if present, is unchanged. Select Load from cloud to reopen it.");};
 $("import").onchange=async()=>{const f=$("import").files[0];if(!f)return;erase();const token=epoch;try{
   if(!active||!(await verified())){if(token===epoch)lock("Sign in again before opening records.");return;}
   if(token!==epoch||!active)return;
   if(f.size>25*1024*1024)throw Error("File exceeds 25 MB.");
   cloudState("Reading file","Checking the selected file…");
   const bytes=await f.arrayBuffer();if(token!==epoch||!active)return;
   const parsed=M.parse(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)));
   const exact=await fingerprint(bytes);if(token!==epoch||!active)return;
   original=exact?bytes:null;originalVerified=exact;showData(parsed,"local file",bytes.byteLength);
   cloudState(exact?"Ready to save":"Local only",exact?"Original file verified. Select Save to private cloud once.":"This is not the exact original export; local analysis is available, but cloud upload is disabled.");controls();
 }catch(e){if(epoch===token&&active){erase();cloudState("File error","No file uploaded.");$("status").textContent="Could not open export: "+e.message;}}};
 function metric(label,value){const n=el("div",undefined,"metric");n.append(el("strong",fmt(value)),el("span",label));return n;}
 function evidence(r,lines){const node=el("div",undefined,"evidence");node.append(el("small",yearLabel(r.year)+(r.inferred?" (inferred)":"")+" · "+r.term+" · "+(r.academic||"cohort unknown")+" · "+r.report+" · "+r.dateText));for(const line of lines)node.append(el("div",line));return node;}
 function details(title,rs,theme){const d=el("details");d.append(el("summary",title+" ("+rs.length+")"));for(const r of rs)d.append(evidence(r,theme?(r.hits[theme]||[]):[r.comment]));return d;}
 function addMatch(x,withRanking=true){const a=el("article",undefined,"result"),h=el("div",undefined,"resultHead");h.append(el("strong",pupilLabel(x.p)),el("span",withRanking?x.matched.length+" / "+selected.size+" themes · "+x.records.length+" reports":x.records.length+" reports","muted"));a.append(h);if(withRanking){for(const id of x.matched){const t=el("span",themeLabel(id),"tag");a.append(t);}for(const id of x.matched)a.append(details(themeLabel(id),x.evidence[id],id));}a.append(details("Filtered reports",x.records));if(x.later.length){a.append(details("Later progress / independence mentions",x.follow));a.append(details("Later school / admissions references",x.dest));a.append(details("All later reports",x.later));}else a.append(el("p","No later year evidence in this export.","muted"));return a;}
 const columns=[
  {id:"name",label:"Pupil name",value:x=>pupilLabel(x.p)},
  {id:"year",label:"School year",value:x=>Math.max(-1,...x.records.map(r=>r.year??-1))},
  {id:"academic",label:"Academic year",value:x=>[...new Set(x.records.map(r=>r.academic).filter(Boolean))].sort().join(", ")},
  {id:"match",label:"Theme matches",value:x=>x.matched.length},
  {id:"themes",label:"Matched themes",value:x=>x.matched.map(themeLabel).join(", ")},
  {id:"cat",label:"CAT4 overall SAS",value:x=>pupilScore(x,"CAT4 overall")},
  {id:"quant",label:"CAT4 quantitative",value:x=>pupilScore(x,"CAT4 quantitative")},
  {id:"ptmScore",label:"PTM SAS",value:x=>pupilScore(x,"PTM")},
  {id:"pteScore",label:"PTE SAS",value:x=>pupilScore(x,"PTE")},
  {id:"reports",label:"Reports",value:x=>x.records.length},
  {id:"later",label:"Later reports",value:x=>x.later.length},
  {id:"progress",label:"Progress / independence",value:x=>x.follow.length},
  {id:"history",label:"Report history R–8",value:x=>x.p.records.length},
  {id:"dest",label:"School references",value:x=>x.dest.length},
  {id:"id",label:"Pupil ID",value:x=>x.p.id}
 ];
 const defaults=["name","year","academic","match","cat","reports","later","history"];
 let layout=columns.map(c=>({id:c.id,visible:defaults.includes(c.id)})),sort=null,scoreRows=[];
 try{const saved=JSON.parse(localStorage.getItem("ofs.viewer.columns.v1")||"null");if(Array.isArray(saved)&&saved.length===columns.length&&new Set(saved.map(x=>x?.id)).size===columns.length&&saved.every(x=>columns.some(c=>c.id===x.id)&&typeof x.visible==="boolean"))layout=saved.map(x=>({id:x.id,visible:x.id==="name"||x.visible}));}catch{}
 function pupilScore(x,test){const years=[...new Set(x.records.map(r=>r.year).filter(y=>y!==null))];if(years.length!==1)return null;const a=scoreRows.filter(r=>r.id===x.p.id&&r.year===years[0]&&r.test===test&&($("academic").value==="all"||r.academic===$("academic").value));return a.length===1?a[0].score:null;}
 function saveLayout(){try{localStorage.setItem("ofs.viewer.columns.v1",JSON.stringify(layout));}catch{}}
 function closeDetail(){const d=$("pupilDetail");if(d.open)d.close();$("pupilTitle").textContent="Pupil reports";$("pupilBody").replaceChildren();}
 function renderColumns(){const list=$("columnList");list.replaceChildren();for(const [i,c] of layout.entries()){
  const row=el("div",undefined,"columnRow"),label=el("label",undefined,"toggle"),box=document.createElement("input");box.type="checkbox";box.checked=c.visible;box.disabled=c.id==="name";box.onchange=()=>{c.visible=box.checked;if(!c.visible&&sort?.id===c.id)sort=null;saveLayout();render();};label.append(box,document.createTextNode(columns.find(k=>k.id===c.id).label));
  const move=(direction,symbol)=>{const b=el("button",symbol);b.type="button";b.disabled=i+direction<0||i+direction>=layout.length;b.setAttribute("aria-label","Move "+columns.find(k=>k.id===c.id).label+(direction<0?" left":" right"));b.onclick=()=>{[layout[i],layout[i+direction]]=[layout[i+direction],layout[i]];saveLayout();renderColumns();render();};return b;};row.append(label,move(-1,"↑"),move(1,"↓"));list.append(row);
 }}
 function openDetail(x,mode){closeDetail();$("pupilTitle").textContent=pupilLabel(x.p)+" · report history";
  const body=$("pupilBody");body.append(el("p","Selected evidence: "+x.records.length+" reports · Later reports: "+x.later.length,"muted"));
  const overview=el("div",undefined,"detailTrend");overview.append(el("strong","Nonblank report coverage, Reception to Year 8"),spark(x.p));body.append(overview);
  const measured=scoreRows.filter(r=>r.id===x.p.id).sort((a,b)=>a.year-b.year||a.test.localeCompare(b.test));if(measured.length){const section=el("details");section.open=true;section.append(el("summary","Imported standardised assessments ("+measured.length+")"));for(const r of measured)section.append(el("div",yearLabel(r.year)+" · "+r.academic+" · "+r.test+" · SAS "+r.score,"evidence"));body.append(section);}
  if(mode==="compare")for(const id of x.matched)body.append(details(themeLabel(id),x.evidence[id],id));
  const current=details("Selected reports",x.records);current.open=true;body.append(current);
  if(x.follow.length)body.append(details("Later progress / independence mentions",x.follow));
  if(x.dest.length)body.append(details("Later school / admissions references",x.dest));
  if(x.later.length)body.append(details(mode==="insights"?"Later evidence matching question":"All later reports",x.later));
  body.append(details("All available historical reports",x.p.records));
  $("pupilDetail").showModal();
 }
 function spark(p){const values=M.history(p),max=Math.max(1,...values),wrap=el("div",undefined,"spark"),ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 108 28");svg.setAttribute("role","img");const summary=values.map((n,i)=>(i===0?"R":i)+": "+n).join(", ");svg.setAttribute("aria-label","Report counts: "+summary);const title=document.createElementNS(ns,"title");title.textContent=summary;svg.append(title);
  for(let i=0;i<values.length;i++){const rect=document.createElementNS(ns,"rect"),h=values[i]?Math.max(3,Math.round(values[i]/max*25)):1;rect.setAttribute("x",String(i*12+1));rect.setAttribute("y",String(27-h));rect.setAttribute("width","9");rect.setAttribute("height",String(h));rect.setAttribute("rx","1.5");rect.setAttribute("class",values[i]?"sparkBar":"sparkEmpty");svg.append(rect);}wrap.append(svg);return wrap;
 }
 function matchDots(x){const row=el("div",undefined,"matchDots");for(const id of selected){const d=el("span",undefined,x.matched.includes(id)?"dot hit":"dot");d.title=themeLabel(id)+(x.matched.includes(id)?": mentioned":": no mention");row.append(d);}row.append(el("span",x.matched.length+"/"+selected.size,"matchNum"));return row;}
 function tableView(container,rows,mode){
  const specs=layout.filter(x=>x.visible).map(x=>columns.find(c=>c.id===x.id)).filter(c=>mode==="compare"||!["match","themes"].includes(c.id));
  const s=sort&&specs.some(c=>c.id===sort.id)?sort:{id:mode==="compare"?"match":"name",dir:mode==="compare"?-1:1};
  const spec=columns.find(c=>c.id===s.id);const sorted=[...rows].sort((a,b)=>{const av=spec.value(a),bv=spec.value(b);if(av===null&&bv!==null)return 1;if(bv===null&&av!==null)return -1;const v=typeof av==="number"?av-bv:String(av).localeCompare(String(bv),"en-GB",{numeric:true});return v*s.dir||(mode==="compare"?b.records.length-a.records.length:0)||pupilLabel(a.p).localeCompare(pupilLabel(b.p));});
  container.replaceChildren();if(!sorted.length){container.append(el("p","No matching evidence in this filter."));return;}
  const bar=el("div",undefined,"tableTop");bar.append(el("span",sorted.length+" pupils · click a name for reports","muted"));const cfg=el("button","Columns ↔");cfg.onclick=()=>{$("columnSettings").open=true;$("columnSettings").scrollIntoView({block:"center"});};bar.append(cfg);container.append(bar);
  const scroll=el("div",undefined,"tableScroll"),table=el("table",undefined,"pupilTable"),thead=el("thead"),hr=el("tr"),tbody=el("tbody");
  for(const c of specs){const th=el("th");th.scope="col";th.className="col-"+c.id;th.setAttribute("aria-sort",s.id===c.id?(s.dir===1?"ascending":"descending"):"none");const b=el("button",c.label+(s.id===c.id?(s.dir===1?" ↑":" ↓"):""));b.onclick=()=>{sort={id:c.id,dir:s.id===c.id?-s.dir:(["name","academic","themes","id"].includes(c.id)?1:-1)};render();};th.append(b);hr.append(th);}thead.append(hr);
  for(const x of sorted.slice(0,limit)){const tr=el("tr");for(const c of specs){const td=el("td");td.className="col-"+c.id;
   if(c.id==="name"){const b=el("button",pupilLabel(x.p),"nameLink");b.onclick=()=>openDetail(x,mode);td.append(b);}
   else if(c.id==="year"){const ys=[...new Set(x.records.map(r=>r.year))].sort((a,b)=>(a??99)-(b??99));td.textContent=ys.map(y=>y===null?"?":y===0?"R":String(y)).join(", ");}
   else if(c.id==="history")td.append(spark(x.p));
   else if(c.id==="match")td.append(matchDots(x));
   else if(c.id==="themes"){for(const id of x.matched)td.append(el("span",themeLabel(id),"miniTag"));}
   else {const value=c.value(x);td.textContent=value===null||value===""?"—":String(value);}
   tr.append(td);}tbody.append(tr);}
  table.append(thead,tbody);scroll.append(table);container.append(scroll);
 }
 function drawCharts(rows){
  const cohort=new Set(rows.map(x=>x.p.id)),coverage=$("coverageChart");coverage.replaceChildren();
  const byYear=Array.from({length:9},(_,y)=>({y,all:data.pupils.filter(p=>p.records.some(r=>r.year===y)).length,subset:data.pupils.filter(p=>cohort.has(p.id)&&p.records.some(r=>r.year===y)).length}));
  const max=Math.max(1,...byYear.map(x=>x.all));for(const x of byYear){const line=el("div",undefined,"coverageRow"),bars=el("div",undefined,"coverageBars");const p=document.createElement("progress");p.max=max;p.value=x.all;p.className="allBar";p.setAttribute("aria-label",x.all+" archive pupils");const q=document.createElement("progress");q.max=max;q.value=x.subset;q.setAttribute("aria-label",x.subset+" filtered pupils");bars.append(p,q);line.append(el("span",yearLabel(x.y)),bars,el("span",x.subset+" / "+x.all,"muted"));coverage.append(line);}
  const type=$("scoreType").value,y=Number($("scoreYear").value),all=scoreRows.filter(x=>x.test===type&&x.year===y),academic=$("academic").value,subset=all.filter(x=>cohort.has(x.id)&&(academic==="all"||x.academic===academic));
  const d=M.distribution(subset,all),summary=$("scoreSummary"),chart=$("scoreDistribution");summary.replaceChildren();chart.replaceChildren();
  const fmtMean=n=>n===null?"—":n.toFixed(1);
  const tiles=el("div",undefined,"metrics");for(const [label,v] of [["Filtered mean SAS",d.left],["All imported mean SAS",d.right]]){const tile=el("div",undefined,"metric");tile.append(el("strong",fmtMean(v.mean)),el("span",label+" · n="+v.n+" · median "+fmtMean(v.median)));tiles.append(tile);}summary.append(tiles);
  if(!all.length){chart.append(el("p","No measured "+type+" scores for "+yearLabel(y)+". Import real assessment results to populate the chart.","muted"));return;}
  const header=el("div",undefined,"pyramidHead");header.append(el("strong","Filtered pupils"),el("span","SAS"),el("strong","All imported pupils"));chart.append(header);
  const maxPct=Math.max(10,...d.bands.flatMap(x=>[x.lp,x.rp])),raw=$("scoreRef").value.trim(),ref=raw===""?null:Number(raw);
  for(const b of d.bands){const row=el("div",undefined,"pyramidRow"),left=el("div",undefined,"pyramidLeft"),right=el("div",undefined,"pyramidRight"),make=(n,pct)=>{const p=document.createElement("progress");p.max=maxPct;p.value=pct;p.setAttribute("aria-label",n+" pupils, "+pct.toFixed(1)+" percent");return p;};
   left.append(el("span",b.l+" · "+b.lp.toFixed(0)+"%","barValue"),make(b.l,b.lp));right.append(make(b.r,b.rp),el("span",b.rp.toFixed(0)+"% · "+b.r,"barValue"));const centre=el("div",b.label,"pyramidAxis");
   if(ref!==null&&ref>=40&&ref<=160&&ref>=b.lo&&ref<b.hi){centre.append(el("small","Ref "+ref));centre.classList.add("referenceBand");}
   if(d.left.mean!==null&&d.left.mean>=b.lo&&d.left.mean<b.hi)centre.append(el("small","L mean"));if(d.right.mean!==null&&d.right.mean>=b.lo&&d.right.mean<b.hi)centre.append(el("small","R mean"));
   row.append(left,centre,right);chart.append(row);}
  chart.append(el("p","Shared horizontal scale: 0% at the centre; "+maxPct.toFixed(0)+"% at each outer edge. Percentages are within each group's scored sample.","muted"));
 }
 function buildChoices(){const container=$("themeChoices");for(const t of M.themes){const b=el("button",t.label);b.type="button";b.title=t.desc;b.setAttribute("aria-pressed",String(selected.has(t.id)));b.onclick=()=>{selected.has(t.id)?selected.delete(t.id):selected.add(t.id);b.setAttribute("aria-pressed",String(selected.has(t.id)));limit=30;render();};container.append(b);$("exploreTheme").append(new Option(t.label,t.id));}}
 const qs=[
  {id:"supportIndependent",title:"Guidance → later independence",description:"Earlier support mentions followed by a later higher-year report mentioning independent work. This is a descriptive sequence, not proof of an intervention effect.",first:["support"],later:["independent"]},
  {id:"mathsProgress",title:"Maths foundations → later progress",description:"Maths-foundation mentions followed by later reports explicitly describing progress, in any subject. Read the reports to determine whether progress concerned maths.",first:["number"],later:["progress"]},
  {id:"explain",title:"Who had explanation targets?",description:"Pupils with comprehension, explanation, evidence or reasoning mentions. Both strengths and targets may match.",first:["explain"],later:[]},
  {id:"recall",title:"Recall and revision",description:"Pupils whose filtered comments mention recall, consolidation, reinforcement or revision.",first:["recall"],later:[]},
  {id:"music",title:"Music and activities",description:"Pupils with music, performance or sport references in the selected evidence.",first:["music","sport"],later:[]},
  {id:"dest",title:"Later school references",description:"Pupils with selected-year evidence and later school or admissions references. Mentions are not verified destinations.",first:[],later:["dest"]}
 ];
 function render(){
  if(!active||!data)return;
  const f=filter(), y=f.year==="all"||f.year==="unknown"?null:Number(f.year);
  const rows=data.pupils.map(p=>({p,records:M.filterRecords(p,f)})).filter(x=>x.records.length);
  $("metrics").replaceChildren(metric("Pupils in export",data.pupils.length),metric("Report entries",data.total),metric("Nonblank comments",data.nonblank),metric("Pupils in filter",rows.length),metric("Filtered reports",rows.reduce((n,x)=>n+x.records.length,0)));
  const mk=x=>M.match(x.p,x.records,[...selected],y??Math.max(...x.records.map(r=>r.year??8)));
  let count=0;
  if(view==="compare"){
   const ranked=rows.map(mk).filter(x=>x.matched.length).sort((a,b)=>b.matched.length-a.matched.length||b.records.length-a.records.length||a.p.id.localeCompare(b.p.id));
   $("compareSummary").textContent=selected.size?fmt(ranked.length)+" pupils have at least one selected theme. "+(y===null?"Select a school year for age-aligned matching.":"Comparison is limited to "+yearLabel(y)+".")+" Ties favour greater report coverage, not greater ability.":"Choose at least one theme.";
   tableView($("matches"),ranked,"compare");count=ranked.length;
  }else if(view==="explore"){
   const t=$("exploreTheme").value,q=$("pupilQuery").value.trim().toLowerCase();
   const filtered=rows.filter(x=>!q||x.p.id.toLowerCase().includes(q)||x.p.name.toLowerCase().includes(q)).map(x=>({...x,records:x.records.filter(r=>!t||r.hits[t])})).filter(x=>x.records.length);
   tableView($("reports"),filtered.map(mk),"explore");count=filtered.length;
  }else if(view==="charts"){
   drawCharts(rows);count=0;
  }else{
   const custom=question==="custom", first=$("firstTheme").value, after=$("laterTheme").value, laterYear=$("laterYear").value; const q=custom?{first:first?[first]:[],later:after?[after]:[],description:"Custom question: "+(first?themeLabel(first):"any earlier report")+(after?" → "+themeLabel(after):"")+(after&&laterYear!=="all"?" in Year "+laterYear:"")+". Mentions are evidence for review, not an attainment measure."}:qs.find(x=>x.id===question),found=[];let eligible=0,observed=0;
   for(const x of rows){
    const matched=x.records.filter(r=>!q.first.length||q.first.some(id=>r.hits[id]));
    if(!matched.length)continue;
    const cutoff=y??Math.max(...matched.map(r=>r.year??8));
    eligible++;const available=x.p.records.filter(r=>r.year!==null&&r.year>cutoff&&(!custom||laterYear==="all"||String(r.year)===laterYear));if(available.length)observed++;const later=available.filter(r=>q.later.some(id=>r.hits[id]));
    if(q.later.length&&!later.length)continue;
    found.push({p:x.p,records:matched,later});
   }
   $("questionText").textContent=q.description+" "+fmt(found.length)+" matches among "+fmt(eligible)+" pupils with qualifying earlier evidence ("+fmt(rows.length)+" in the filter)."+(q.later.length?" "+fmt(observed)+" of those "+fmt(eligible)+" have eligible later reports; "+fmt(eligible-observed)+" lack follow-up evidence. Missing follow-up is not failure.":"");
   tableView($("questionResults"),found.map(x=>({...mk(x),later:x.later,follow:x.later.filter(r=>r.hits.independent||r.hits.progress),dest:x.later.filter(r=>r.hits.dest)})),"insights");count=found.length;
   const freqs=M.themes.map(t=>({t,n:rows.filter(x=>x.records.some(r=>r.hits[t.id])).length})).sort((a,b)=>b.n-a.n);
   $("frequencies").replaceChildren(...freqs.map(({t,n})=>{const box=el("div",undefined,"frequency"),bar=el("div",undefined,"bar"),meter=document.createElement("progress");meter.max=Math.max(1,rows.length);meter.value=n;meter.setAttribute("aria-label",t.label);box.append(el("span",t.label),meter,el("span",n+" / "+rows.length));return box;}));
  }
  $("columnSettings").hidden=view==="charts";$("resultFooter").hidden=view==="charts";$("more").hidden=count<=limit;$("shown").textContent="Showing "+Math.min(count,limit)+" of "+count+" pupils";
 }
 buildChoices();
 renderColumns();
 $("resetColumns").onclick=()=>{layout=columns.map(c=>({id:c.id,visible:defaults.includes(c.id)}));sort=null;saveLayout();renderColumns();render();};
 $("closeDetail").onclick=closeDetail;$("pupilDetail").addEventListener("close",()=>{$("pupilTitle").textContent="Pupil reports";$("pupilBody").replaceChildren();});
 for(const t of M.scoreTypes)$("scoreType").append(new Option(t,t));for(let y=0;y<=8;y++)$("scoreYear").append(new Option(yearLabel(y),String(y)));$("scoreYear").value="5";
 for(const id of ["scoreType","scoreYear","scoreRef"])$(id).addEventListener(id==="scoreRef"?"input":"change",render);
 $("scoreImport").onchange=async()=>{const f=$("scoreImport").files[0];$("scoreImport").value="";if(!f||!active||!data)return;const token=epoch;
  try{if(f.size>5*1024*1024)throw Error("Assessment file exceeds 5 MB.");if(!(await verified())){if(token===epoch)lock("Sign in again.");return;}const text=await f.text();if(token!==epoch||!active)return;const imported=M.importScores(text,data.pupils);scoreRows=imported.rows;$("scoreStatus").textContent=imported.rows.length+" measured scores imported · "+imported.unmatched+" unmatched/ambiguous names skipped · "+imported.duplicates+" duplicate rows ignored. This import is held in memory only.";render();}catch(e){if(active&&token===epoch)$("scoreStatus").textContent="Import failed: "+e.message+" Previous scores, if any, unchanged.";}
 };
 $("scoreTemplate").onclick=()=>{const url=URL.createObjectURL(new Blob(["pupil,schoolYear,academicYear,test,score\n"],{type:"text/csv"})),a=el("a");a.href=url;a.download="ofs-assessment-template.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};

 for(const t of M.themes){$("firstTheme").append(new Option(t.label,t.id));$("laterTheme").append(new Option(t.label,t.id));} $("firstTheme").value="support";$("laterTheme").value="independent";$("askCustom").onclick=()=>{question="custom";for(const x of $("presets").children)x.setAttribute("aria-pressed","false");limit=30;render();};
 for(const q of qs){const b=el("button",q.title);b.setAttribute("aria-pressed",String(q.id===question));b.onclick=()=>{question=q.id;for(const x of $("presets").children)x.setAttribute("aria-pressed",String(x===b));limit=30;render();};$("presets").append(b);}
 for(const b of document.querySelectorAll("[data-view]"))b.onclick=()=>{closeDetail();view=b.dataset.view;sort=null;for(const x of document.querySelectorAll("[data-view]"))x.setAttribute("aria-selected",String(x===b));for(const x of document.querySelectorAll(".view"))x.hidden=x.id!==view;limit=30;render();};
 for(const id of ["year","term","academic","query","pupilQuery","exploreTheme","names"])$(id).addEventListener(["query","pupilQuery"].includes(id)?"input":"change",()=>{closeDetail();limit=30;render();});
 $("reset").onclick=()=>{$("year").value="5";$("term").value="all";$("academic").value="all";$("query").value="";$("pupilQuery").value="";$("exploreTheme").value="";limit=30;render();};
 $("more").onclick=()=>{limit+=30;render();};
 window.addEventListener("storage",e=>{if(e.key==="app-monitor.admin-session.v2")lock("Shared sign-in changed. Sign in again.");});
 window.addEventListener("pagehide",()=>lock("Session hidden; reopen the archive after signing in."));
 window.addEventListener("pageshow",e=>{if(e.persisted){auth?.restoreSession();void (async()=>{if(await verified())unlock();})();}});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)void recheck();});
 setInterval(recheck,45000);
 (async()=>{if(auth?.restoreSession()&&await verified())unlock();else lock("Use your existing App Monitor passkey.");})();
})();
