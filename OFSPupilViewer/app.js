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
   data=parsed;const years=[...new Set(data.pupils.flatMap(p=>p.records.map(r=>r.academic)).filter(Boolean))].sort();
   $("academic").replaceChildren(new Option("All cohorts","all"));for(const y of years)$("academic").append(new Option(y,y));
   $("status").textContent="Loaded from "+source+" · "+(bytes/1024/1024).toFixed(2)+" MiB · "+fmt(data.pupils.length)+" pupils.";
   $("dataArea").hidden=false;limit=15;render();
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
 let auth=window.AppsPasskeyAuth?.create({baseUrl:API,sessionStoreKey:"app-monitor.admin-session.v2"}),data=null,active=false,view="compare",limit=15,selected=new Set(["number","recall","explain","support"]),question="supportIndependent",epoch=0;
 const themeLabel=id=>M.themes.find(x=>x.id===id)?.label||id;
 const yearLabel=y=>y===null?"Unclear year":y===0?"Reception":"Year "+y;
 const pupilLabel=p=>$("names").checked?p.name+" · "+p.id:p.id;
 const fmt=n=>Number(n).toLocaleString("en-GB");
 const filter=()=>({year:$("year").value,term:$("term").value,academic:$("academic").value,query:$("query").value});
 function erase(){epoch++;cancelRequest();original=null;originalVerified=false;cloudSaved=false;data=null;$("import").value="";$("dataArea").hidden=true;$("names").checked=false;for(const id of ["metrics","matches","reports","questionResults","frequencies","compareSummary","questionText","shown"])$(id).replaceChildren();for(const id of ["query","pupilQuery","cat","ptm","pte"])$(id).value="";$("academic").replaceChildren(new Option("All cohorts","all"));$("status").textContent="Choose your original OFS export.";controls();}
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
 function buildChoices(){const container=$("themeChoices");for(const t of M.themes){const b=el("button",t.label);b.type="button";b.title=t.desc;b.setAttribute("aria-pressed",String(selected.has(t.id)));b.onclick=()=>{selected.has(t.id)?selected.delete(t.id):selected.add(t.id);b.setAttribute("aria-pressed",String(selected.has(t.id)));limit=15;render();};container.append(b);$("exploreTheme").append(new Option(t.label,t.id));}}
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
   $("matches").replaceChildren(...ranked.slice(0,limit).map(x=>addMatch(x)));count=ranked.length;
   if(!count)$("matches").append(el("p","No matching evidence in this filter."));
  }else if(view==="explore"){
   const t=$("exploreTheme").value,q=$("pupilQuery").value.trim().toLowerCase();
   const filtered=rows.filter(x=>!q||x.p.id.toLowerCase().includes(q)||x.p.name.toLowerCase().includes(q)).map(x=>({...x,records:x.records.filter(r=>!t||r.hits[t])})).filter(x=>x.records.length);
   $("reports").replaceChildren(...filtered.slice(0,limit).map(x=>addMatch(mk(x),false)));count=filtered.length;if(!count)$("reports").append(el("p","No report evidence matches."));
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
   $("questionResults").replaceChildren(...found.slice(0,limit).map(x=>{const a=el("article",undefined,"result");a.append(el("strong",pupilLabel(x.p)));a.append(details("Earlier / selected evidence",x.records));if(q.later.length)a.append(details("Later evidence",x.later));return a;}));count=found.length;
   const freqs=M.themes.map(t=>({t,n:rows.filter(x=>x.records.some(r=>r.hits[t.id])).length})).sort((a,b)=>b.n-a.n);
   $("frequencies").replaceChildren(...freqs.map(({t,n})=>{const box=el("div",undefined,"frequency"),bar=el("div",undefined,"bar"),meter=document.createElement("progress");meter.max=Math.max(1,rows.length);meter.value=n;meter.setAttribute("aria-label",t.label);box.append(el("span",t.label),meter,el("span",n+" / "+rows.length));return box;}));
  }
  $("more").hidden=count<=limit;$("shown").textContent="Showing "+Math.min(count,limit)+" of "+count+" pupils";
 }
 buildChoices();
 for(const t of M.themes){$("firstTheme").append(new Option(t.label,t.id));$("laterTheme").append(new Option(t.label,t.id));} $("firstTheme").value="support";$("laterTheme").value="independent";$("askCustom").onclick=()=>{question="custom";for(const x of $("presets").children)x.setAttribute("aria-pressed","false");limit=15;render();};
 for(const q of qs){const b=el("button",q.title);b.setAttribute("aria-pressed",String(q.id===question));b.onclick=()=>{question=q.id;for(const x of $("presets").children)x.setAttribute("aria-pressed",String(x===b));limit=15;render();};$("presets").append(b);}
 for(const b of document.querySelectorAll("[data-view]"))b.onclick=()=>{view=b.dataset.view;for(const x of document.querySelectorAll("[data-view]"))x.setAttribute("aria-selected",String(x===b));for(const x of document.querySelectorAll(".view"))x.hidden=x.id!==view;limit=15;render();};
 for(const id of ["year","term","academic","query","pupilQuery","exploreTheme","names"])$(id).addEventListener(["query","pupilQuery"].includes(id)?"input":"change",()=>{limit=15;render();});
 $("reset").onclick=()=>{$("year").value="5";$("term").value="all";$("academic").value="all";$("query").value="";$("pupilQuery").value="";$("exploreTheme").value="";limit=15;render();};
 $("more").onclick=()=>{limit+=15;render();};
 window.addEventListener("storage",e=>{if(e.key==="app-monitor.admin-session.v2")lock("Shared sign-in changed. Sign in again.");});
 window.addEventListener("pagehide",()=>lock("Session hidden; reopen the archive after signing in."));
 window.addEventListener("pageshow",e=>{if(e.persisted){auth?.restoreSession();void (async()=>{if(await verified())unlock();})();}});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)void recheck();});
 setInterval(recheck,45000);
 (async()=>{if(auth?.restoreSession()&&await verified())unlock();else lock("Use your existing App Monitor passkey.");})();
})();
