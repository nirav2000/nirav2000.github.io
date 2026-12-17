(function mount(){
 "use strict";
 const M=window.OFSModel, $=id=>document.getElementById(id), el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const API="https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor";
 const CLOUD="https://ofs-private-archive.nirav2000-github.workers.dev/snapshot",SIZE=3047102,HASH="d4828bf4c7960c1655b89553c742ff298e763315ebf721dfa426187cf48881a5";
 let original=null,originalVerified=false,cloudBusy=false,cloudSaved=false,requestController=null;
 const ASSESS_URL="https://ofs-private-archive.nirav2000-github.workers.dev/assessments",ASSESS_FILES=[{size:916562,hash:"f2c751a3eac93437aa8b4cee2fda12c9b0d9c4142148f7f367c270cd0ab05ad7"},{size:915235,hash:"7481edaacd4bae69314a300b1a5450e4fd4604cd765b04ee3d06b42b14aa92f2"},{size:914775,hash:"3fb8d63606c632d736bb504cb5f5268b7ecb7eb79669cb95fabd2cff95a87184"},{size:707667,hash:"4fe44e87d1d4bfdc61249dde21075748c526e9f263b82d9781ab4cffd471824f"},{size:705057,hash:"0a478645c4e074d6512a66a9978ccca50c2d8b531f09bd62db5e7b2c8c9762fd"},{size:703311,hash:"f4487a0f42c93f2ea28fc58c8afd835cdb077f46866426cc767c6f95b79d028f"},{size:702411,hash:"3e264fdfa085d5cd92696055fc9bc28ac7d0119211840a7a5e35cf5e172079c7"}];
 const refFields=[["cat","CAT4 overall"],["quantRef","CAT4 quantitative"],["vrRef","CAT4 verbal"],["nvrRef","CAT4 non-verbal"],["spatialRef","CAT4 spatial"],["ptm","PTM"],["pte","PTE"]];
 let reference=null,assessmentHash=null,currentCohort=null,referenceTerms=[],referenceNotes=[];
 let assessments=null,assessmentBytes=null,assessmentSaved=false,assessmentBusy=false,assessmentEpoch=0,assessmentController=null,assessmentSort={key:"name",dir:1};
 function assessState(label,message){$("assessState").textContent=label;$("assessMessage").textContent=message;}
 function assessControls(){$("saveAssess").disabled=!active||assessmentBusy||!assessmentBytes||assessmentSaved;$("loadAssess").disabled=!active||!data||assessmentBusy;$("bundleImport").disabled=!active||!data||assessmentBusy;}
 function eraseAssess(){assessmentEpoch++;assessmentController?.abort();assessmentController=null;assessmentBusy=false;assessments=null;assessmentBytes=null;assessmentHash=null;assessmentSaved=false;scoreRows=[];reference=null;currentCohort=null;referenceTerms=[];referenceNotes=[];$("referenceTiming").textContent="";$("referenceTiming").hidden=true;$("sameAge").disabled=true;$("similarityMode").value="entered";$("pairPupil").replaceChildren(new Option("Choose a pupil",""));$("pairSubject").replaceChildren(new Option("All subjects","all"));for(const [id] of refFields)$(id).value="";$("referenceInfo").textContent="Load the private reference-inclusive assessment archive or enter Sai’s scores here.";$("bundleImport").value="";$("assessmentSearch").value="";for(const id of ["assessmentResults","assessmentSummary","passChart","scatterPlot","nearestList","referenceGaps","pointDetails","mapMetrics","mapReference","mapCoverage","currentComparison","currentAxisStrip","currentDistribution","scoreTail","scoreYearBreakdown","attainmentComparison","mapScope","mapTails","progressSummary","progressMetrics","progressPlot","progressResults","pairStatus","pairScores","pairEffort","pairPass","pairReports","pairNotes"])$(id).replaceChildren();$("assessState").textContent="Not checked";$("assessMessage").textContent="Assessment archive loads after the reports.";assessControls();}
 async function assessFingerprint(bytes){if(!ASSESS_FILES.some(x=>x.size===bytes.byteLength))return null;const h=[...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(b=>b.toString(16).padStart(2,"0")).join("");return ASSESS_FILES.find(x=>x.size===bytes.byteLength&&x.hash===h)||null;}
 async function assessRequest(method,body,signal){return fetch(ASSESS_URL,{method,headers:{...auth.authHeaders(),...(method==="PUT"?{"Content-Type":"application/json"}:{})},...(body?{body}:{}),signal,cache:"no-store",redirect:"error",credentials:"omit"});}
 function useAssessmentBundle(bundle){const joined=M.joinAssessments(bundle,data.pupils),cohort=M.currentCohort(bundle.currentCohort),terms=M.referenceReports(bundle.referenceReports);referenceTerms=terms;referenceNotes=Array.isArray(bundle.referenceEvidence?.notes)?bundle.referenceEvidence.notes:[];assessments=joined;scoreRows=joined.scoreRows;currentCohort=cohort;const old=$("academic").querySelector("option[data-current]");if(old)old.remove();if(cohort&&![...$("academic").options].some(o=>o.value===cohort.academic)){const opt=new Option(cohort.academic+" · current cohort",cohort.academic);opt.dataset.current="true";$("academic").append(opt);}applyReference(bundle.reference);const counts=bundle.counts||{};$("scoreStatus").textContent=fmt(joined.scoreRows.length)+" measured scores · "+fmt(joined.passRows.length)+" distinct PASS profiles · "+fmt(joined.linked)+" report links. "+fmt(counts.glDuplicateRows||0)+" duplicate GL rows and "+fmt(counts.passDuplicateRows||0)+" copied PASS profiles removed. "+(cohort?cohort.peers.length+" current peers, stored separately. ":"")+(referenceTerms.length?referenceTerms.length+" original reference reports. ":"")+"Uncertain dates and ambiguous names remain flagged.";$("scoreSplit").value="gender";render();}
 async function loadAssessments(){
  if(!active||!data||assessmentBusy)return;const token=++assessmentEpoch,controller=new AbortController();assessmentController=controller;assessmentBusy=true;assessControls();assessState("Checking","Checking the private assessment archive…");
  try{const response=await assessRequest("GET",null,controller.signal);if(token!==assessmentEpoch||!active)return;if(response.status===401){lock("Passkey session expired.");return;}if(response.status===404){assessState("Not uploaded","Choose the supplied deduplicated assessment JSON and save it once.");return;}if(!response.ok)throw Error("HTTP "+response.status);const bytes=await response.arrayBuffer();const file=await assessFingerprint(bytes);if(!file)throw Error("Assessment archive fingerprint mismatch");if(token!==assessmentEpoch||!active)return;useAssessmentBundle(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)));assessmentSaved=true;assessmentBytes=null;assessState("Synced",file?.hash===ASSESS_FILES[0].hash?"Latest private assessment archive loaded.":"An older private assessment archive is synced. Upload the latest corrected JSON once to update all devices.");}
  catch(e){if(token===assessmentEpoch&&active)assessState("Unavailable","Assessment archive not loaded: "+e.message);}
  finally{if(token===assessmentEpoch){assessmentBusy=false;assessmentController=null;assessControls();}}
 }
 async function importAssessmentBundle(file){if(!file||!active||!data||assessmentBusy)return;const token=++assessmentEpoch;assessmentBusy=true;assessControls();assessState("Checking","Verifying the deduplicated assessment file…");
  try{if(!(await verified())){if(token===assessmentEpoch)lock("Sign in again.");return;}if(!ASSESS_FILES.some(x=>x.size===file.size))throw Error("Choose the verified OFS assessment JSON, not the original workbooks.");const bytes=await file.arrayBuffer();const verifiedFile=await assessFingerprint(bytes);if(!verifiedFile)throw Error("Assessment file fingerprint mismatch.");if(token!==assessmentEpoch||!active)return;useAssessmentBundle(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)));assessmentBytes=bytes;assessmentHash=verifiedFile.hash;assessmentSaved=false;assessState("Ready to save","Assessment records linked. Select Save assessments to private cloud once.");}
  catch(e){if(token===assessmentEpoch&&active)assessState("Import failed",e.message);}
  finally{if(token===assessmentEpoch){assessmentBusy=false;assessControls();}}
 }
 async function saveAssessments(){if(!active||!assessmentBytes||assessmentBusy||assessmentSaved)return;if(!confirm("Save the verified assessment archive to private Cloudflare storage? Confirm that you are authorised to retain these school records."))return;
  const token=++assessmentEpoch,bytes=assessmentBytes,controller=new AbortController();assessmentController=controller;assessmentBusy=true;assessControls();assessState("Uploading","Saving and checking the complete private assessment archive…");
  try{if(!(await verified())){if(token===assessmentEpoch)lock("Sign in again.");return;}if(token!==assessmentEpoch||!active)return;const response=await assessRequest("PUT",bytes,controller.signal);if(token!==assessmentEpoch||!active)return;if(response.status===401){lock("Passkey session expired.");return;}if(!response.ok)throw Error("HTTP "+response.status);const result=await response.json();if(token!==assessmentEpoch||!active)return;if(!result.ok||!result.verified||result.sha256!==assessmentHash)throw Error("Storage verification not confirmed");assessmentSaved=true;assessmentBytes=null;assessmentHash=null;assessState("Synced","Verified assessments saved. Other devices load them automatically after sign-in.");}
  catch(e){if(token===assessmentEpoch&&active)assessState("Not saved",e.message+" · retry Save assessments.");}
  finally{if(token===assessmentEpoch){assessmentBusy=false;assessmentController=null;assessControls();}}
 }
 function cloudState(label,message){$("cloudState").textContent=label;$("cloudMessage").textContent=message;}
 function controls(){$("saveCloud").disabled=!active||cloudBusy||!originalVerified||!original||cloudSaved;$("loadCloud").disabled=!active||cloudBusy;}
 function cancelRequest(){requestController?.abort();requestController=null;cloudBusy=false;}
 async function fingerprint(bytes){if(bytes.byteLength!==SIZE)return false;const hex=[...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(b=>b.toString(16).padStart(2,"0")).join("");return hex===HASH;}
 function showData(parsed,source,bytes){
   if(data&&data!==parsed){eraseAssess();$("scoreStatus").textContent="Assessment records will be reloaded for this report archive.";}
   closeDetail();data=parsed;const years=[...new Set(data.pupils.flatMap(p=>p.records.map(r=>r.academic)).filter(Boolean))].sort();
   $("academic").replaceChildren(new Option("All cohorts","all"));for(const y of years)$("academic").append(new Option(y,y));
   $("status").textContent="Loaded from "+source+" · "+(bytes/1024/1024).toFixed(2)+" MiB · "+fmt(data.pupils.length)+" pupils.";
   $("dataArea").hidden=false;render();assessControls();void loadAssessments();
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
 let auth=window.AppsPasskeyAuth?.create({baseUrl:API,approvalScope:'ofs',approvalButton:$("login"),sessionStoreKey:"app-monitor.admin-session.v2"}),data=null,active=false,view="compare",selected=new Set(["number","recall","explain","support"]),question="supportIndependent",epoch=0;
 const themeLabel=id=>M.themes.find(x=>x.id===id)?.label||id;
 const yearLabel=y=>y===null?"Unclear year":y===0?"Reception":"Year "+y;
 const pupilLabel=p=>$("names").checked?p.name:p.id;
 const fmt=n=>Number(n).toLocaleString("en-GB");
 const filter=()=>({year:$("year").value,term:$("term").value,academic:$("academic").value,query:$("query").value});
 function erase(){epoch++;cancelRequest();original=null;originalVerified=false;cloudSaved=false;data=null;eraseAssess();$("import").value="";$("dataArea").hidden=true;$("names").checked=true;scoreRows=[];$("scoreImport").value="";$("scoreRef").value="";$("progressOverride").value="";$("scoreStatus").textContent="No assessment scores imported. The original archive has no CAT4, PTM or PTE numerical scores.";closeDetail();for(const id of ["metrics","matches","reports","questionResults","frequencies","compareSummary","questionText","shown","coverageChart","scoreSummary","scoreDistribution"])$(id).replaceChildren();for(const id of ["query","pupilQuery",...refFields.map(([id])=>id)])$(id).value="";$("academic").replaceChildren(new Option("All cohorts","all"));$("status").textContent="Choose your original OFS export.";controls();}
 function lock(msg){active=false;erase();$("workspace").hidden=true;$("gate").hidden=false;$("authState").textContent="Locked";$("authMessage").textContent=msg||"";}
 function unlock(){active=true;$("workspace").hidden=false;$("gate").hidden=true;$("authState").textContent="Access verified";controls();assessControls();void loadCloud();}
 async function verified(){if(!auth)return false;try{const s=await auth.validateSession();return ['passkey','device'].includes(s?.method);}catch{return false;}}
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
  {id:"year",label:"School year",value:x=>x.profile?x.profile.year:Math.max(-1,...x.records.map(r=>r.year??-1))},
  {id:"academic",label:"Academic year",value:x=>x.profile?x.profile.academic:[...new Set(x.records.map(r=>r.academic).filter(Boolean))].sort().join(", ")},
  {id:"match",label:"Theme matches",value:x=>x.matched.length},
  {id:"themes",label:"Matched themes",value:x=>x.matched.map(themeLabel).join(", ")},
  {id:"distance",label:"SAS distance",value:x=>x.distance??null},
  {id:"cat",label:"CAT4 overall SAS",value:x=>pupilScore(x,"CAT4 overall")},
  {id:"vr",label:"CAT4 verbal",value:x=>pupilScore(x,"CAT4 verbal")},
  {id:"nvr",label:"CAT4 non-verbal",value:x=>pupilScore(x,"CAT4 non-verbal")},
  {id:"spatial",label:"CAT4 spatial",value:x=>pupilScore(x,"CAT4 spatial")},
  {id:"quant",label:"CAT4 quantitative",value:x=>pupilScore(x,"CAT4 quantitative")},
  {id:"ptmScore",label:"PTM SAS",value:x=>pupilScore(x,"PTM")},
  {id:"pteScore",label:"PTE SAS",value:x=>pupilScore(x,"PTE")},
  {id:"passMean",label:"PASS average",value:x=>pupilPASS(x,"Average")},
  {id:"passConfidence",label:"PASS confidence",value:x=>pupilPASS(x,"ConfInLearn")},
  {id:"reports",label:"Reports",value:x=>x.records.length},
  {id:"later",label:"Later reports",value:x=>x.later.length},
  {id:"progress",label:"Progress / independence",value:x=>x.follow.length},
  {id:"history",label:"Report history R–8",value:x=>x.p.records.length},
  {id:"dest",label:"School references",value:x=>x.dest.length},
  {id:"id",label:"Pupil ID",value:x=>x.p.id}
 ];
 const defaults=["name","year","academic","distance","cat","vr","quant","nvr","spatial","ptmScore","pteScore","match","reports","later","history"];
 let layout=columns.map(c=>({id:c.id,visible:defaults.includes(c.id)})),sort=null,scoreRows=[];
 try{const saved=JSON.parse(localStorage.getItem("ofs.viewer.columns.v1")||"null");if(Array.isArray(saved)&&saved.length===columns.length&&new Set(saved.map(x=>x?.id)).size===columns.length&&saved.every(x=>columns.some(c=>c.id===x.id)&&typeof x.visible==="boolean"))layout=saved.map(x=>({id:x.id,visible:x.id==="name"||x.visible}));}catch{}
 function pupilScore(x,test){if(x.profile)return x.profile.scores[test]??null;const years=[...new Set(x.records.map(r=>r.year).filter(y=>y!==null))];if(years.length!==1)return null;const a=scoreRows.filter(r=>r.id===x.p.id&&r.year===years[0]&&r.test===test&&($("academic").value==="all"||r.academic===$("academic").value));return a.length===1?a[0].score:null;}
 function pupilPASS(x,key){if(!assessments)return null;const years=x.profile?[x.profile.year]:[...new Set(x.records.map(r=>r.year).filter(y=>y!==null))];if(years.length!==1||years[0]===null)return null;const a=assessments.passRows.filter(r=>r.person.id===x.p.id&&r.schoolYear===years[0]&&Number.isFinite(r.scores[key])&&($("academic").value==="all"||r.periods.some(period=>periodAcademic(period)===$("academic").value)));return a.length?Number((a.reduce((s,r)=>s+r.scores[key],0)/a.length).toFixed(1)):null;}
 function periodAcademic(period){const m=String(period).match(/^(Autumn|Spring|Summer) (20\d{2})$/);if(!m)return "";const y=Number(m[2]);return m[1]==="Autumn"?y+"–"+String(y+1).slice(-2):(y-1)+"–"+String(y).slice(-2);}
 function assessmentHistory(person,body){
  if(!assessments)return;const gl=assessments.glRows.filter(r=>r.person.id===person.id&&Object.keys(r.scores).length).sort((a,b)=>a.assessmentYear-b.assessmentYear),pass=assessments.passRows.filter(r=>r.person.id===person.id).sort((a,b)=>a.schoolYear-b.schoolYear);
  if(!gl.length&&!pass.length)return;
  const title=el("h3","Assessment timeline");body.append(title);
  if(gl.length){const table=el("table",undefined,"pupilTable"),head=el("thead"),tr=el("tr");for(const label of ["Calendar year","School year","CAT4","Quant","VR","NVR","Spatial","PTM","PTE"]){const th=el("th",label);tr.append(th);}head.append(tr);table.append(head);const tbody=el("tbody");for(const r of gl){const row=el("tr");for(const v of [r.assessmentYear,r.schoolYear===null?"Unclear":yearLabel(r.schoolYear),r.scores["CAT4 overall"],r.scores["CAT4 quantitative"],r.scores["CAT4 verbal"],r.scores["CAT4 non-verbal"],r.scores["CAT4 spatial"],r.scores.PTM,r.scores.PTE])row.append(el("td",String(v??"—")));const audit=M.catAudit(r.scores);row.title=r.yearStatus+(audit?.flag?" · Exported overall "+audit.exported+"; battery mean "+audit.mean.toFixed(2)+". Verify source.":"");if(audit?.flag)row.children[2].append(el("small","Mean mismatch","auditFlag"));tbody.append(row);}table.append(tbody);const scroll=el("div",undefined,"tableScroll");scroll.append(table);body.append(scroll,el("p","GL school year inferred from the later register; hover or inspect Assessment explorer for confidence. Unclear years are never used for age-aligned matching.","muted"));}
  if(pass.length){const d=el("details");d.open=true;d.append(el("summary","PASS profiles ("+pass.length+")"));for(const r of pass){const section=el("div",undefined,"evidence");section.append(el("strong",yearLabel(r.schoolYear)+" · "+r.periods.join(" / ")),el("p",r.dateStatus,"muted"));for(const [k,label] of M.passFields){const row=el("div",undefined,"coverageRow"),bar=document.createElement("progress");bar.max=100;bar.value=r.scores[k];row.append(el("span",label),bar,el("span",String(r.scores[k])));section.append(row);}d.append(section);}body.append(d);}
 }
 function applyReference(raw){
  reference=null;
  if(raw&&raw.schemaVersion===1&&raw.scores&&typeof raw.scores==="object"){
   reference={currentSchoolYear:Number.isInteger(raw.currentSchoolYear)?raw.currentSchoolYear:null,currentAcademicYear:String(raw.currentAcademicYear||""),assessmentSchoolYear:Number.isInteger(raw.assessmentSchoolYear)?raw.assessmentSchoolYear:null,assessmentTerm:String(raw.assessmentTerm||""),assessmentAcademicYear:String(raw.assessmentAcademicYear||""),resultsIssuedSchoolYear:Number.isInteger(raw.resultsIssuedSchoolYear)?raw.resultsIssuedSchoolYear:null,resultsIssuedAcademicYear:String(raw.resultsIssuedAcademicYear||""),resultsIssuedTerm:String(raw.resultsIssuedTerm||""),resultsIssuedForm:String(raw.resultsIssuedForm||""),assessmentTimingSource:String(raw.assessmentTimingSource||""),note:String(raw.note||""),scores:{}};
   for(const [id,t] of refFields){const v=raw.scores[t];if(v&&Number.isFinite(v.value)&&v.value>=40&&v.value<=160){reference.scores[t]={value:v.value,status:["approximate","documented","reported"].includes(v.status)?v.status:"unverified",source:String(v.source||"")};$(id).value=String(v.value);}else $(id).value="";}
   $("compareMethod").value="scores";$("similarityMode").value=M.catBatteryKeys.every(k=>Number.isFinite(reference.scores[k]?.value))?"batteries":"entered";$("includeApprox").checked=false;sort=null;
   if(reference.resultsIssuedSchoolYear!==null&&reference.assessmentSchoolYear!==null&&reference.resultsIssuedSchoolYear!==reference.assessmentSchoolYear){applyAssessmentScope();$("startYear").value=String(reference.assessmentSchoolYear);$("endYear").value=String(Math.min(8,reference.assessmentSchoolYear+1));}
  }
  updateReferenceNotice();
 }
 function referenceValue(t,include=true){
  const f=refFields.find(x=>x[1]===t);if(!f)return null;const raw=$(f[0]).value.trim(),v=Number(raw);if(!raw||!Number.isFinite(v)||v<40||v>160)return null;
  const origin=reference?.scores[t],status=origin&&origin.value===v?origin.status:"entered";
  if(!include&&status==="approximate")return null;
  return {value:v,status,source:origin&&origin.value===v?origin.source:"Entered in this session"};
 }
 function refValues(){return Object.fromEntries(refFields.map(([,t])=>[t,referenceValue(t,$("includeApprox").checked)?.value]).filter(([,v])=>Number.isFinite(v)));}
 function similarityRefs(){return M.similarityReference(refValues(),$("similarityMode").value);}
 function applyAssessmentScope(){if(!reference||reference.assessmentSchoolYear===null)return;$("year").value=String(reference.assessmentSchoolYear);$("scoreYear").value=String(reference.assessmentSchoolYear);clearReportScope();$("scoreCalendar").value="all";$("mapCalendar").value="all";sort=null;}
 function referencePeriod(){if(!reference)return "Test period unconfirmed";return reference.assessmentSchoolYear===null?"Test year unconfirmed":yearLabel(reference.assessmentSchoolYear)+" · "+[reference.assessmentTerm,reference.assessmentAcademicYear].filter(Boolean).join(" ");}
 function resultsPeriod(){return reference?.resultsIssuedSchoolYear!=null?yearLabel(reference.resultsIssuedSchoolYear)+" · "+[reference.resultsIssuedTerm,reference.resultsIssuedAcademicYear,reference.resultsIssuedForm].filter(Boolean).join(" "):"Reporting period unconfirmed";}
 function refText(t){const r=referenceValue(t);return r?(r.status==="approximate"?"~":"")+r.value:"—";}
 function updateReferenceNotice(){const labels=refFields.map(([,t])=>{const v=referenceValue(t);return v?t+" "+refText(t)+" ("+v.status+")":null;}).filter(Boolean);
  const when=reference?("Current "+(reference.currentSchoolYear===null?"school year unknown":yearLabel(reference.currentSchoolYear))+" "+reference.currentAcademicYear+". "+(reference.assessmentSchoolYear===null?"Actual assessment school year unconfirmed; age-aligned comparison is exploratory.": "CAT4 assessment "+yearLabel(reference.assessmentSchoolYear)+(reference.assessmentTerm?" · "+reference.assessmentTerm:"")+(reference.assessmentAcademicYear?" "+reference.assessmentAcademicYear:"")+". ")+reference.note):"Reference results entered here are not verified by this archive.";
  $("referenceInfo").textContent=labels.length?labels.join(" · ")+" — "+when:"Load the private reference-inclusive assessment archive or enter Sai’s scores here.";$("referenceTiming").textContent=reference?"CAT4 taken: "+referencePeriod()+" | Results issued: "+resultsPeriod()+" | Current: "+yearLabel(reference.currentSchoolYear)+" "+reference.currentAcademicYear+" — "+(reference.assessmentTimingSource||"Check original source for assessment timing."): ""; $("referenceTiming").hidden=!reference; $("sameAge").disabled=reference?.assessmentSchoolYear==null;
 }
 function profilesInFilter(){const f=filter();return M.scoreProfiles(scoreRows).filter(r=>(f.year==="all"||f.year==="unknown"&&r.year===null||String(r.year)===f.year)&&(f.academic==="all"||r.academic===f.academic));}
 function profilePerson(id){const c=currentCohort?.peers.find(x=>x.id===id);if(c)return c;const p=data.pupils.find(x=>x.id===id);if(p)return p;return assessments?[...assessments.people.values()].find(x=>x.id===id):null;}
 function profileMatch(profile,reportFilter=false){const p=profilePerson(profile.id);if(!p)return null;const f=filter(),records=M.filterRecords(p,{year:profile.year===null?"unknown":String(profile.year),academic:profile.academic||"all",term:reportFilter?f.term:"all",query:reportFilter?f.query:""});
  const m=M.match(p,records,[...selected],profile.year??8);return {...m,profile};
 }
 function currentProfilesInFilter(separate=false){
  if(!currentCohort||!$("showCurrent").checked)return [];
  const f=filter();if(!separate&&(f.year!=="all"&&f.year!==String(currentCohort.schoolYear)||f.academic!=="all"&&f.academic!==currentCohort.academic))return [];
  return currentCohort.peers.map(p=>({id:p.id,year:p.schoolYear,academic:p.academic,current:true,scores:p.usable,reported:p.scores,yearStatus:"Current school year; test date unconfirmed"}));
 }
 function currentScoreText(p,t){const r=p?.scores[t];return !r?"—":String(r.value)+(r.status==="uncertain"?"?":r.status==="calculated"?"*":"");}
 function openCurrent(p){closeDetail();$("pupilTitle").textContent=pupilLabel(p)+" · current Year 5";const b=$("pupilBody");b.append(el("p",currentCohort.source,"currentNotice"),el("p",p.note),el("p","Reported maths (test type unconfirmed): "+(p.reportedMaths||"—"),"muted"));
  const t=el("table",undefined,"pupilTable"),body=el("tbody");for(const test of M.scoreTypes){const tr=el("tr");tr.append(el("td",test),el("td",currentScoreText(p,test)),el("td",p.scores[test]?.status||"Not supplied"));body.append(tr);}t.append(body);b.append(t);$("pupilDetail").showModal();
 }
 function drawCurrentTable(container){
  container.replaceChildren();const profiles=currentProfilesInFilter(true);if(!profiles.length)return;
  const panel=el("div",undefined,"subpanel");panel.append(el("h3","Current Year 5 friends · separate from historical year filter"),el("p",currentCohort.source+" Test dates unconfirmed; not part of the age-aligned historical cohort. "+" Uncertain entries (?) are excluded from plots; calculated results (*) are not official overall scores. Missing tests stay blank.","muted"));
  const table=el("table",undefined,"pupilTable"),head=el("thead"),hr=el("tr"),body=el("tbody");
  for(const title of ["Pupil",...M.scoreTypes,"Maths note","Original note"])hr.append(el("th",title));head.append(hr);
  const sr=el("tr",undefined,"saiRow");for(const v of ["Sai · reference",...M.scoreTypes.map(refText),"—","Reference profile"])sr.append(el("th",v));head.append(sr);table.append(head);
  for(const profile of profiles){const p=profilePerson(profile.id),tr=el("tr",undefined,"currentRow"),cell=el("td"),b=el("button",pupilLabel(p),"nameLink");b.onclick=()=>openCurrent(p);cell.append(b);tr.append(cell);for(const test of M.scoreTypes)tr.append(el("td",currentScoreText(p,test)));tr.append(el("td",p.reportedMaths||"—"),el("td",p.note));body.append(tr);}
  table.append(body);const wrap=el("div",undefined,"tableScroll");wrap.append(table);panel.append(wrap);container.append(panel);
 }
 function drawCurrentStrip(container,tests){
  container.replaceChildren();const peers=currentProfilesInFilter(true).map(p=>profilePerson(p.id));if(!peers.length)return;
  const panel=el("div",undefined,"subpanel");panel.append(el("h3","Current friends · available individual scores"),el("p","Orange = reported or calculated; testing year unconfirmed. A question mark is shown in the notes table instead of plotted. The green point is Sai. Not included in historical averages.","muted"));
  for(const t of [...new Set(tests)]){const known=peers.filter(p=>Number.isFinite(p.usable[t])),ref=referenceValue(t);const section=el("div",undefined,"currentStrip");section.append(el("strong",t+" · "+known.length+"/"+peers.length+" current friends"));
   const marks=[...(ref?[{label:"Sai",score:ref.value,current:false,reference:true}]:[]),...known.map(p=>({label:pupilLabel(p),score:p.usable[t],current:true,person:p}))];
   if(!marks.length){section.append(el("p","No comparable score supplied.","muted"));panel.append(section);continue;}
   for(const m of marks){const line=el("div",undefined,"stripRow"),label=m.person?el("button",m.label,"nameLink"):el("strong",m.label),svg=svgNode("svg",{viewBox:"0 0 240 16",role:"img","aria-label":m.label+" "+m.score}),x=10+(m.score-40)/120*220; if(m.person)label.onclick=()=>openCurrent(m.person);svg.append(svgNode("line",{x1:10,x2:230,y1:8,y2:8,class:"scoreGrid"}),svgNode("line",{x1:120,x2:120,y1:1,y2:15,class:"scoreNorm"}),svgNode("circle",{cx:x,cy:8,r:5,class:m.reference?"saiDot":"currentDot"}));line.append(label,svg,el("span",m.person?currentScoreText(m.person,t):refText(t)));section.append(line);}
   panel.append(section);
  }
  container.append(panel);
 }
 function referenceRow(specs){const tr=el("tr",undefined,"saiRow"),byCol={cat:"CAT4 overall",quant:"CAT4 quantitative",vr:"CAT4 verbal",nvr:"CAT4 non-verbal",spatial:"CAT4 spatial",ptmScore:"PTM",pteScore:"PTE"};
  for(const c of specs){const cell=el("th");cell.scope="col";cell.className="col-"+c.id;
   if(c.id==="name"){const b=el("button","Sai · reference","nameLink");b.onclick=()=>{$("referenceDetails").open=true;$("referenceDetails").scrollIntoView({block:"center"});};cell.append(b);}
   else if(byCol[c.id]){const v=referenceValue(byCol[c.id]);cell.textContent=refText(byCol[c.id]);if(v)cell.title=v.status+" · "+v.source;}
   else if(c.id==="year")cell.textContent=reference?.assessmentSchoolYear===null?"Test year ?":reference?.assessmentSchoolYear!==undefined?yearLabel(reference.assessmentSchoolYear):"—";
   else if(c.id==="academic")cell.textContent=reference?.assessmentAcademicYear?reference.assessmentAcademicYear+" (CAT4 test)":reference?.currentAcademicYear?"Current "+reference.currentAcademicYear:"—";
   else if(c.id==="distance")cell.textContent=Object.keys(similarityRefs()).length?"0 (ref)":"—";
   else cell.textContent="—";tr.append(cell);
  }return tr;
 }
 function saveLayout(){try{localStorage.setItem("ofs.viewer.columns.v1",JSON.stringify(layout));}catch{}}
 function closeDetail(){const d=$("pupilDetail");if(d.open)d.close();$("pupilTitle").textContent="Pupil reports";$("pupilBody").replaceChildren();}
 function renderColumns(){const list=$("columnList");list.replaceChildren();for(const [i,c] of layout.entries()){
  const row=el("div",undefined,"columnRow"),label=el("label",undefined,"toggle"),box=document.createElement("input");box.type="checkbox";box.checked=c.visible;box.disabled=c.id==="name";box.onchange=()=>{c.visible=box.checked;if(!c.visible&&sort?.id===c.id)sort=null;saveLayout();render();};label.append(box,document.createTextNode(columns.find(k=>k.id===c.id).label));
  const move=(direction,symbol)=>{const b=el("button",symbol);b.type="button";b.disabled=i+direction<0||i+direction>=layout.length;b.setAttribute("aria-label","Move "+columns.find(k=>k.id===c.id).label+(direction<0?" left":" right"));b.onclick=()=>{[layout[i],layout[i+direction]]=[layout[i+direction],layout[i]];saveLayout();renderColumns();render();};return b;};row.append(label,move(-1,"↑"),move(1,"↓"));list.append(row);
 }}
 function openDetail(x,mode){if(x.p.current){openCurrent(x.p);return;}closeDetail();$("pupilTitle").textContent=pupilLabel(x.p)+" · report history";
  const body=$("pupilBody");const pairButton=el("button","Compare with Sai side by side","primary");pairButton.onclick=()=>{closeDetail();changeView("pair");$("pairPupil").value=x.p.id;render();};body.append(pairButton);body.append(el("p","Selected evidence: "+x.records.length+" reports · Later reports: "+x.later.length,"muted"));
  const overview=el("div",undefined,"detailTrend");overview.append(el("strong","Nonblank report coverage, Reception to Year 8"),spark(x.p));body.append(overview);
  const measured=scoreRows.filter(r=>r.id===x.p.id).sort((a,b)=>a.year-b.year||a.test.localeCompare(b.test));if(measured.length){const section=el("details");section.open=true;section.append(el("summary","Imported standardised assessments ("+measured.length+")"));for(const r of measured)section.append(el("div",yearLabel(r.year)+" · "+r.academic+" · "+r.test+" · SAS "+r.score,"evidence"));body.append(section);}
  scoreTrend(x.p,body);assessmentHistory(x.p,body);
  if(mode==="compare")for(const id of x.matched)body.append(details(themeLabel(id),x.evidence[id],id));
  const current=details("Selected reports",x.records);current.open=true;body.append(current);
  if(x.follow.length)body.append(details("Later progress / independence mentions",x.follow));
  if(x.dest.length)body.append(details("Later school / admissions references",x.dest));
  if(x.later.length)body.append(details(mode==="insights"?"Later evidence matching question":"All later reports",x.later));
  body.append(details("All available historical reports",x.p.records));
  $("pupilDetail").showModal();
 }
 function scoreTrend(p,body){
  const series=M.scoreProfiles(scoreRows.filter(r=>r.id===p.id)).filter(r=>r.year!==null).sort((a,b)=>a.year-b.year);if(!series.length)return;
  const section=el("div",undefined,"subpanel"),head=el("h3","Measured score history"),svg=svgNode("svg",{viewBox:"0 0 360 178",role:"img","aria-label":"Historical standardised scores by school year"}),styles=[["CAT4 overall","trendCat"],["PTM","trendMath"],["PTE","trendEnglish"]];
  section.append(head);
  for(const v of [40,60,80,100,120,140,160]){const y=15+(160-v)*1.15;svg.append(svgNode("line",{x1:32,x2:348,y1:y,y2:y,class:v===100?"scoreNorm":"scoreGrid"}),svgNode("text",{x:27,y:y+3,"text-anchor":"end",class:"plotTick"},v));}
  for(let yr=0;yr<=8;yr++)svg.append(svgNode("text",{x:32+yr*39.5,y:171,"text-anchor":"middle",class:"plotTick"},yr===0?"R":yr));
  const legend=el("div",undefined,"plotLegend");for(const [t,cls] of styles){const pts=series.filter(r=>Number.isFinite(r.scores[t])),label=el("span");label.append(el("i",undefined,cls),document.createTextNode(t));legend.append(label);if(!pts.length)continue;
   if(pts.length>1)svg.append(svgNode("polyline",{points:pts.map(r=>(32+r.year*39.5)+","+(15+(160-r.scores[t])*1.15)).join(" "),class:"trendLine "+cls}));
   for(const r of pts){const dot=svgNode("circle",{cx:32+r.year*39.5,cy:15+(160-r.scores[t])*1.15,r:3.7,class:"trendPoint "+cls});dot.append(svgNode("title",{},t+" · "+yearLabel(r.year)+" · "+r.scores[t]));svg.append(dot);}}
  section.append(svg,legend,el("p","Lines connect observed tests only; missing years are not estimated.","muted"));body.append(section);
 }
 function spark(p){const values=M.history(p),max=Math.max(1,...values),wrap=el("div",undefined,"spark"),ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 108 28");svg.setAttribute("role","img");const summary=values.map((n,i)=>(i===0?"R":i)+": "+n).join(", ");svg.setAttribute("aria-label","Report counts: "+summary);const title=document.createElementNS(ns,"title");title.textContent=summary;svg.append(title);
  for(let i=0;i<values.length;i++){const rect=document.createElementNS(ns,"rect"),h=values[i]?Math.max(3,Math.round(values[i]/max*25)):1;rect.setAttribute("x",String(i*12+1));rect.setAttribute("y",String(27-h));rect.setAttribute("width","9");rect.setAttribute("height",String(h));rect.setAttribute("rx","1.5");rect.setAttribute("class",values[i]?"sparkBar":"sparkEmpty");svg.append(rect);}wrap.append(svg);return wrap;
 }
 function matchDots(x){const row=el("div",undefined,"matchDots");for(const id of selected){const d=el("span",undefined,x.matched.includes(id)?"dot hit":"dot");d.title=themeLabel(id)+(x.matched.includes(id)?": mentioned":": no mention");row.append(d);}row.append(el("span",x.matched.length+"/"+selected.size,"matchNum"));return row;}
 function tableView(container,rows,mode){
  const specs=layout.filter(x=>x.visible||(x.id==="distance"&&mode==="compare"&&$("compareMethod").value==="scores")).map(x=>columns.find(c=>c.id===x.id)).filter(c=>mode==="compare"||!["match","themes","distance"].includes(c.id));
  const s=sort&&specs.some(c=>c.id===sort.id)?sort:{id:mode==="compare"?($("compareMethod").value==="scores"?"distance":"match"):"name",dir:mode==="compare"&&$("compareMethod").value!=="scores"?-1:1};
  const spec=columns.find(c=>c.id===s.id);const sorted=[...rows].sort((a,b)=>{const av=spec.value(a),bv=spec.value(b);if(av===null&&bv!==null)return 1;if(bv===null&&av!==null)return -1;const v=typeof av==="number"?av-bv:String(av).localeCompare(String(bv),"en-GB",{numeric:true});return v*s.dir||(mode==="compare"?b.records.length-a.records.length:0)||pupilLabel(a.p).localeCompare(pupilLabel(b.p));});
  container.replaceChildren();if(!sorted.length&&mode!=="compare"){container.append(el("p","No matching evidence in this filter."));return;}
  const bar=el("div",undefined,"tableTop");bar.append(el("span",sorted.length+" "+(mode==="compare"&&$("compareMethod").value==="scores"?"assessment observations":"pupils")+" · all results loaded · click a name for reports","muted"));const cfg=el("button","Columns ↔");cfg.onclick=()=>{$("columnSettings").open=true;$("columnSettings").scrollIntoView({block:"center"});};bar.append(cfg);container.append(bar);
  const scroll=el("div",undefined,"tableScroll"),table=el("table",undefined,"pupilTable"),thead=el("thead"),hr=el("tr"),tbody=el("tbody");
  for(const c of specs){const th=el("th");th.scope="col";th.className="col-"+c.id;th.setAttribute("aria-sort",s.id===c.id?(s.dir===1?"ascending":"descending"):"none");const b=el("button",c.label+(s.id===c.id?(s.dir===1?" ↑":" ↓"):""));b.onclick=()=>{sort={id:c.id,dir:s.id===c.id?-s.dir:(["name","academic","themes","id","distance"].includes(c.id)?1:-1)};render();};th.append(b);hr.append(th);}thead.append(hr);if(mode==="compare"){table.classList.add("comparisonTable");thead.append(referenceRow(specs));}
  for(const x of sorted){const tr=el("tr",undefined,x.p.current?"currentRow":undefined);for(const c of specs){const td=el("td");td.className="col-"+c.id;
   if(c.id==="name"){const b=el("button",pupilLabel(x.p),"nameLink");b.onclick=()=>openDetail(x,mode);td.append(b);if(x.p.current)td.append(el("small","Current · reported","currentTag"));}
   else if(c.id==="year"&&x.profile){td.textContent=x.profile.year===null?"?":yearLabel(x.profile.year);td.title=x.profile.yearStatus||"";}
   else if(c.id==="year"){const ys=[...new Set(x.records.map(r=>r.year))].sort((a,b)=>(a??99)-(b??99));td.textContent=ys.map(y=>y===null?"?":y===0?"R":String(y)).join(", ");}
   else if(c.id==="history")td.append(spark(x.p));
   else if(c.id==="match"){if(x.p.current)td.textContent="—";else td.append(matchDots(x));}
   else if(c.id==="themes"){for(const id of x.matched)td.append(el("span",themeLabel(id),"miniTag"));}
   else if(c.id==="distance"){td.textContent=Number.isFinite(x.distance)?x.distance.toFixed(1).replace(/\.0$/,""):"—";}
   else if(["cat","quant","vr","nvr","spatial","ptmScore","pteScore"].includes(c.id)&&mode==="compare"){const value=c.value(x);const t={cat:"CAT4 overall",quant:"CAT4 quantitative",vr:"CAT4 verbal",nvr:"CAT4 non-verbal",spatial:"CAT4 spatial",ptmScore:"PTM",pteScore:"PTE"}[c.id],rv=referenceValue(t);td.append(el("span",x.p.current?currentScoreText(x.p,t):value===null?"—":String(value)));if(rv&&Number.isFinite(value)){const d=value-rv.value;td.append(el("small",(rv.status==="approximate"?"~":"")+(d>0?"+":"")+Number(d.toFixed(1)),"scoreDelta"));}}
   else {const value=c.value(x);td.textContent=value===null||value===""?"—":String(value);}
   tr.append(td);}tbody.append(tr);}
  table.append(thead,tbody);scroll.append(table);container.append(scroll);
 }
 function drawCharts(rows){
  const cohort=new Set(rows.map(x=>x.p.id)),coverage=$("coverageChart");coverage.replaceChildren();
  const byYear=Array.from({length:9},(_,y)=>({y,all:data.pupils.filter(p=>p.records.some(r=>r.year===y)).length,subset:data.pupils.filter(p=>cohort.has(p.id)&&p.records.some(r=>r.year===y)).length}));
  const max=Math.max(1,...byYear.map(x=>x.all));for(const x of byYear){const line=el("div",undefined,"coverageRow"),bars=el("div",undefined,"coverageBars");const p=document.createElement("progress");p.max=max;p.value=x.all;p.className="allBar";p.setAttribute("aria-label",x.all+" archive pupils");const q=document.createElement("progress");q.max=max;q.value=x.subset;q.setAttribute("aria-label",x.subset+" filtered pupils");bars.append(p,q);line.append(el("span",yearLabel(x.y)),bars,el("span",x.subset+" / "+x.all,"muted"));coverage.append(line);}
  const type=$("scoreType").value,y=$("scoreYear").value,cal=$("scoreCalendar").value,periodRows=scoreRows.filter(x=>x.test===type&&(cal==="all"||M.profileCalendar(x)===Number(cal))),all=periodRows.filter(x=>y==="all"||(y==="unknown"?x.year===null:x.year===Number(y))),academic=$("academic").value,byGender=$("scoreSplit").value==="gender"&&!!assessments,subset=all.filter(x=>cohort.has(x.id)&&(academic==="all"||x.academic===academic)),leftRows=byGender?all.filter(r=>r.gender==="M"):subset,rightRows=byGender?all.filter(r=>r.gender==="F"):all,leftName=byGender?"Male":"Report-filtered",rightName=byGender?"Female":"All imported";
  drawCurrentStrip($("currentDistribution"),[type]);
  const d=M.distribution(leftRows,rightRows),summary=$("scoreSummary"),chart=$("scoreDistribution");summary.replaceChildren();chart.replaceChildren();
  const fmtMean=n=>n===null?"—":n.toFixed(1);
  const tiles=el("div",undefined,"metrics");for(const [label,v] of [[leftName+" mean SAS",d.left],[rightName+" mean SAS",d.right]]){const tile=el("div",undefined,"metric");tile.append(el("strong",fmtMean(v.mean)),el("span",label+" · n="+v.n+" · median "+fmtMean(v.median)));tiles.append(tile);}const overall=M.stats(all),total=el("div",undefined,"metric");total.append(el("strong",fmtMean(overall.mean)),el("span","Overall mean SAS · n="+overall.n+" · median "+fmtMean(overall.median)));tiles.prepend(total);summary.append(tiles);
  const rawRef=$("scoreRef").value.trim(),activeRef=rawRef===""?referenceValue(type,$("includeApprox").checked)?.value??null:Number(rawRef),r=Number.isFinite(activeRef)&&activeRef>=40&&activeRef<=160?activeRef:null;
  drawTail($("scoreTail"),all.map(x=>x.score),r,(y==="all"?"All test school years":y==="unknown"?"Unclear test school year":yearLabel(Number(y)))+" · "+(cal==="all"?"All testing years":cal));
  drawYearBreakdown(periodRows,r,type,cal);drawAttainment(y,cal);
  if(!all.length){chart.append(el("p","No measured "+type+" scores for "+(y==="all"?"all years":yearLabel(Number(y)))+". Import real assessment results to populate the chart.","muted"));return;}
  const header=el("div",undefined,"pyramidHead");header.append(el("strong",leftName+" (n="+d.left.n+")"),el("span","SAS"),el("strong",rightName+" (n="+d.right.n+")"));chart.append(header);
  const maxPct=Math.max(10,...d.bands.flatMap(x=>[x.lp,x.rp])),raw=$("scoreRef").value.trim(),ref=raw===""?referenceValue(type,$("includeApprox").checked)?.value??null:Number(raw);
  for(const b of d.bands){const row=el("div",undefined,"pyramidRow"),left=el("div",undefined,"pyramidLeft"),right=el("div",undefined,"pyramidRight"),make=(n,pct)=>{const p=document.createElement("progress");p.max=maxPct;p.value=pct;p.setAttribute("aria-label",n+" scores, "+pct.toFixed(1)+" percent");return p;};
   left.append(el("span",b.l+" · "+b.lp.toFixed(0)+"%","barValue"),make(b.l,b.lp));right.append(make(b.r,b.rp),el("span",b.rp.toFixed(0)+"% · "+b.r,"barValue"));const centre=el("div",b.label,"pyramidAxis");
   if(ref!==null&&ref>=40&&ref<=160&&ref>=b.lo&&ref<b.hi){centre.append(el("small","Ref "+ref));centre.classList.add("referenceBand");}
   if(d.left.mean!==null&&d.left.mean>=b.lo&&d.left.mean<b.hi)centre.append(el("small","L mean"));if(d.right.mean!==null&&d.right.mean>=b.lo&&d.right.mean<b.hi)centre.append(el("small","R mean"));
   row.append(left,centre,right);chart.append(row);}
  chart.append(el("p","Shared horizontal scale: 0% at the centre; "+maxPct.toFixed(0)+"% at each outer edge. Percentages are within each group's scored sample.","muted"));
 }
 function tailLabel(s){return s.below===null?"Enter a reference score for counts below/equal/above.":s.below+" below · "+s.equal+" equal · "+s.above+" above";}
 function drawTail(target,values,ref,label){
  target.replaceChildren();const s=M.relativeCounts(values,ref);
  const box=el("div",undefined,"tailCard");box.append(el("strong",label),el("div",s.n?"Range "+s.min+"–"+s.max+" · "+s.n+" measured scores":"No measured scores in this selection","muted"));
  if(Number.isFinite(ref)){const tiles=el("div",undefined,"metrics tailTiles");tiles.append(metric("Below "+ref,s.below),metric("Equal to "+ref,s.equal),metric("Above "+ref,s.above));box.append(tiles);
   if(s.n&&s.below+s.equal===0)box.append(el("p","No recorded score in this selection is at or below the reference. This does not mean none exist in other years or among untested pupils.","muted"));
  }else box.append(el("p",tailLabel(s),"muted"));target.append(box);
 }
 function drawYearBreakdown(rows,ref,test,calendar){
  const target=$("scoreYearBreakdown");target.replaceChildren();const groups=[...Array.from({length:9},(_,y)=>y),null].filter(y=>rows.some(r=>r.year===y)||assessments?.glRows.some(r=>r.schoolYear===y&&(calendar==="all"||String(r.assessmentYear)===calendar)));
  if(!groups.length){target.append(el("p","No historical scores loaded.","muted"));return;}
  const table=el("table",undefined,"pupilTable yearBreakdown"),head=el("thead"),header=el("tr"),body=el("tbody");for(const label of ["School year","Scored","Missing*","Min","Mean","Below","Equal","Above","At/below"]){header.append(el("th",label));}head.append(header);table.append(head);
  function row(y,overall=false){
   const a=overall?rows:rows.filter(r=>r.year===y),s=M.relativeCounts(a.map(r=>r.score),ref),total=assessments?.glRows.filter(r=>(overall||r.schoolYear===y)&&(calendar==="all"||String(r.assessmentYear)===calendar)).length;
   const tr=el("tr",undefined,overall?"totalRow":undefined),cell=el("td"),b=el("button",overall?"All years":yearLabel(y),"nameLink");b.onclick=()=>{$("scoreYear").value=overall?"all":y===null?"unknown":String(y);render();};cell.append(b);tr.append(cell);
   const values=[s.n,total===undefined?"—":Math.max(0,total-s.n),s.min,s.mean===null?null:s.mean.toFixed(1),s.below,s.equal,s.above,s.below===null?null:(s.below+s.equal)+" / "+s.n];
   for(const v of values)tr.append(el("td",String(v??"—")));body.append(tr);
  }
  for(const y of groups)row(y);row(null,true);table.append(body);const wrap=el("div",undefined,"tableScroll");wrap.append(table);target.append(wrap,el("p","* Missing = GL export rows without this score, not necessarily pupils who should have sat the test. Repeated testing years count as observations. No data is inferred for untested pupils.","muted"));
 }
 function drawAttainment(year,calendar){
  const target=$("attainmentComparison");target.replaceChildren();const profiles=M.scoreProfiles(scoreRows).filter(r=>(year==="all"||(year==="unknown"?r.year===null:r.year===Number(year)))&&(calendar==="all"||M.profileCalendar(r)===Number(calendar)));
  for(const [test,label] of [["PTM","Maths (PTM)"],["PTE","English (PTE)"]]){
   const s=M.attainmentSummary(profiles,test),box=el("div",undefined,"tailCard"),bar=el("div",undefined,"headrow");bar.append(el("strong",label+" minus CAT4 overall"));const button=el("button","View score map");button.onclick=()=>{clearReportScope();$("year").value=year;$("mapCalendar").value=calendar;$("axisX").value="CAT4 overall";$("axisY").value=test;changeView("spatial");};bar.append(button);box.append(bar);
   if(!s.n){box.append(el("p","No paired measurements.","muted"));target.append(box);continue;}
   box.append(el("p",s.n+" paired observations · mean difference "+(s.mean>=0?"+":"")+s.mean.toFixed(1)+" SAS"));
   const c=el("div",undefined,"gapSplit");for(const [label,n,cls] of [["Below CAT4",s.below,"gapBelow"],["Equal",s.equal,"gapEqual"],["Above CAT4",s.above,"gapAbove"]]){const col=el("div"),p=document.createElement("progress");p.max=s.n;p.value=n;p.className=cls;col.append(el("small",label+" "+n),p);c.append(col);}box.append(c);
   const a=referenceValue(test,$("includeApprox").checked),b=referenceValue("CAT4 overall",$("includeApprox").checked);if(a&&b)box.append(el("p","Sai: "+((a.status==="approximate"||b.status==="approximate")?"approximately ":"")+(a.value-b.value>=0?"+":"")+(a.value-b.value)+" SAS","referenceNotice"));target.append(box);
  }
 }
 function clearReportScope(){$("academic").value="all";$("term").value="all";$("query").value="";}
 function drawMapTails(historical,xt,yt,rx,ry){
  const target=$("mapTails");target.replaceChildren();for(const [t,ref] of [[xt,rx],...(yt===xt?[]:[[yt,ry]])]){const wrap=el("div");drawTail(wrap,historical.map(p=>p.scores[t]),ref,t+" · all available scores, including points missing the other axis");target.append(wrap);}
 }
 function populatePairChoices(){
  const s=$("pairPupil"),old=s.value,people=new Map(data.pupils.map(p=>[p.id,p]));
  if(assessments)for(const p of assessments.people.values())if(!people.has(p.id))people.set(p.id,p);
  s.replaceChildren(new Option("Choose a historical pupil",""));for(const p of [...people.values()].sort((a,b)=>pupilLabel(a).localeCompare(pupilLabel(b))))s.append(new Option(pupilLabel(p)+(p.identityStatus?.startsWith("ambiguous")?" · "+p.id:""),p.id));if(people.has(old))s.value=old;
  const sub=$("pairSubject"),prev=sub.value,labels=[...new Set(referenceTerms.flatMap(t=>t.sections.map(s=>s.title)))].sort();sub.replaceChildren(new Option("All subjects","all"));for(const name of labels)sub.append(new Option(name,name));if(labels.includes(prev))sub.value=prev;
 }
 function pairTable(headers,rows,target){
  const table=el("table",undefined,"pupilTable"),head=el("thead"),hr=el("tr"),body=el("tbody");for(const label of headers)hr.append(el("th",label));head.append(hr);table.append(head);
  for(const values of rows){const tr=el("tr");for(const v of values)tr.append(el("td",String(v??"—")));body.append(tr);}
  table.append(body);const wrap=el("div",undefined,"tableScroll");wrap.append(table);target.append(wrap);
 }
 function pairPanel(id,title,note){const panel=el("div",undefined,"subpanel");panel.append(el("h3",title));if(note)panel.append(el("p",note,"muted"));$(id).append(panel);return panel;}
 function drawPair(){
  populatePairChoices();for(const id of ["pairScores","pairEffort","pairPass","pairReports","pairNotes"])$(id).replaceChildren();
  const person=profilePerson($("pairPupil").value),year=$("pairYear").value,term=$("pairTerm").value,subject=$("pairSubject").value,yearOK=y=>year==="all"||Number(year)===y,termOK=t=>term==="all"||t===term;
  const terms=referenceTerms.filter(t=>yearOK(t.schoolYear)&&termOK(t.term)),label=person?pupilLabel(person):"Historical pupil",records=person?person.records.filter(r=>yearOK(r.year)&&termOK(r.term)):[];
  $("pairStatus").textContent=terms.length+" original reference term reports · "+records.length+" nonblank historical report entries. "+(!referenceTerms.length?"Load the latest private assessment bundle for the original reference reports. ":"")+(!person?"Choose a pupil to compare.":"");
  const score=pairPanel("pairScores","Standardised academic assessments","CAT4 reference year is shown when documented. PTM/PTE may have a different or unconfirmed test period. Historical rows are not automatically aligned to the current year.");
  const profiles=person?M.scoreProfiles(scoreRows.filter(r=>r.id===person.id)).filter(r=>yearOK(r.year)).sort((a,b)=>M.profileCalendar(a)-M.profileCalendar(b)):[];
  const rows=M.scoreTypes.map(t=>[t,refText(t),...profiles.map(r=>r.scores[t]??"—")]);
  rows.push(["Arithmetic mean · four CAT batteries","—",...profiles.map(r=>{const a=M.catAudit(r.scores);return a?a.mean.toFixed(2)+(a.flag?" ⚠":""):"—";})]);
  pairTable(["Assessment","Sai · "+referencePeriod(),...profiles.map(r=>label+" · "+yearLabel(r.year)+" ("+M.profileCalendar(r)+")")],rows,score);
  for(const r of profiles){const a=M.catAudit(r.scores);if(a?.flag)score.append(el("p",yearLabel(r.year)+": exported overall "+a.exported+" differs from four-battery arithmetic mean "+a.mean.toFixed(2)+" by "+a.difference.toFixed(2)+" SAS. Verify the original assessment. Overall-score comparisons retain the exported overall; four-battery similarity does not count the overall.","auditNotice"));}
  const effort=pairPanel("pairEffort","Teacher-awarded effort grades","Printed report grades only. Historical numerical effort grades are absent; PASS is a separate measure.");
  const et=terms.filter(t=>t.sections.some(s=>s.effort!==null)),subjects=[...new Set(et.flatMap(t=>t.sections.filter(s=>s.effort!==null).map(s=>s.title)))].filter(s=>subject==="all"||s===subject);
  if(subjects.length){
   pairTable(["Subject",...et.map(t=>"Y"+t.schoolYear+" "+t.term)],subjects.map(s=>[s,...et.map(t=>t.sections.find(x=>x.title===s)?.effort??"—")]),effort);
   const series=subject==="all"?subjects.filter(s=>["Maths","English","Tutor comment"].includes(s)):subjects;
   if(series.length){const W=640,H=230,L=45,R=15,T=15,B=35,values=et.flatMap(t=>t.sections.filter(s=>series.includes(s.title)&&s.effort!==null).map(s=>Number(s.effort))),lo=Math.min(3,Math.floor(Math.min(...values))),hi=Math.max(5,Math.ceil(Math.max(...values))),X=i=>L+(et.length===1?.5:i/(et.length-1))*(W-L-R),Y=v=>T+(hi-v)/(hi-lo)*(H-T-B),svg=svgNode("svg",{viewBox:"0 0 "+W+" "+H,role:"img","aria-label":"Printed effort grades by term"}),legend=el("div",undefined,"plotLegend");
    for(let v=lo;v<=hi;v+=.5)svg.append(svgNode("line",{x1:L,x2:W-R,y1:Y(v),y2:Y(v),class:"scoreGrid"}),svgNode("text",{x:L-6,y:Y(v)+3,"text-anchor":"end",class:"plotTick"},v));
    for(const [i,t] of et.entries())svg.append(svgNode("text",{x:X(i),y:H-12,"text-anchor":"middle",class:"plotTick"},"Y"+t.schoolYear+" "+t.term.slice(0,3)));
    for(const [i,s] of series.entries()){const cls=["trendCat","trendMath","trendEnglish"][i%3],pts=et.map((t,j)=>({j,v:t.sections.find(x=>x.title===s)?.effort})).filter(p=>p.v!=null),key=el("span");key.append(el("i",undefined,cls),document.createTextNode(s));legend.append(key);if(pts.length>1)svg.append(svgNode("polyline",{points:pts.map(p=>X(p.j)+","+Y(Number(p.v))).join(" "),class:"trendLine "+cls}));for(const p of pts)svg.append(svgNode("circle",{cx:X(p.j),cy:Y(Number(p.v)),r:4,class:"trendPoint "+cls}));}
    effort.append(svg,legend);
   }
  }else effort.append(el("p","No printed effort grades in the selected reports.","muted"));
  const pass=pairPanel("pairPass","PASS attitudes to learning","No measured reference PASS profile has been supplied. Teacher effort grades cannot be converted to PASS.");
  const pr=person&&assessments?assessments.passRows.filter(r=>r.person.id===person.id&&yearOK(r.schoolYear)):[];if(pr.length){pairTable(["Factor",...pr.map(r=>yearLabel(r.schoolYear)+" · "+r.periods.join(" / "))],M.passFields.map(([k,l])=>[l,...pr.map(r=>r.scores[k])]),pass);for(const r of pr)pass.append(el("p",r.periods.join(" / ")+": "+r.dateStatus,"muted"));}else pass.append(el("p","No historical PASS profile in this selection.","muted"));
  const report=$("pairReports"),slots=new Map();report.append(el("h3","Reports aligned by school year and term"));
  const slot=(y,t)=>{const k=y+"|"+t;if(!slots.has(k))slots.set(k,{year:y,term:t,ref:null,history:[]});return slots.get(k);};
  for(const t of terms)slot(t.schoolYear,t.term).ref=t;for(const r of records)slot(r.year,r.term).history.push(r);
  for(const g of [...slots.values()].sort((a,b)=>(a.year??99)-(b.year??99)||["Autumn","Spring","Summer","Unspecified"].indexOf(a.term)-["Autumn","Spring","Summer","Unspecified"].indexOf(b.term))){
   const card=el("div",undefined,"subpanel"),grid=el("div",undefined,"pairGrid"),left=el("div",undefined,"pairReference"),right=el("div",undefined,"pairHistorical");card.append(el("h3",yearLabel(g.year)+" · "+g.term));left.append(el("h4","Sai"+(g.ref?" · "+g.ref.academicYear:"")));right.append(el("h4",label));
   if(!g.ref)left.append(el("p","No original reference report in this period.","muted"));else{const t=g.ref;left.append(el("p",t.sourceFile+" · pages "+t.pageStart+"–"+t.pageEnd+(t.attendance==null?"":" · Attendance "+t.attendance),"muted"));
    for(const s of t.sections.filter(s=>subject==="all"||s.title===subject)){const d=el("details",undefined,"pairSection");d.append(el("summary",s.title+(s.effort!==null?" · Effort "+s.effort:"")));d.open=subject!=="all"||/maths|english|literacy|tutor|form|class teacher/i.test(s.title);
     for(const b of s.textBlocks)d.append(el("strong",b.kind),el("p",b.text));if(s.ratings.length){const tb=el("table",undefined,"pairRatingTable"),body=el("tbody");for(const r of s.ratings){const tr=el("tr");tr.append(el("td",r.label),el("td",r.rating));body.append(tr);}tb.append(body);d.append(tb);}d.append(el("p","Original PDF page "+s.page,"muted"));left.append(d);}
    const raw=el("details");raw.append(el("summary","Original page text"));for(const pg of t.pages)raw.append(el("h4","Page "+pg.page),el("pre",pg.text,"pairRawText"));left.append(raw);}
   if(!g.history.length)right.append(el("p","No historical report for this period.","muted"));for(const r of g.history){const a=el("div",undefined,"evidence");a.append(el("strong",r.report),el("p",(r.academic||"Academic year not explicit")+" · "+r.dateText,"muted"),el("p",r.comment));right.append(a);}grid.append(left,right);card.append(grid);report.append(card);
  }
  if(!slots.size)report.append(el("p","No reports match this selection.","muted"));
  const notes=pairPanel("pairNotes","Separate school communications and parent observations","These are separate from the original term reports.");
  for(const n of referenceNotes.filter(n=>year==="all"||n.schoolYear===Number(year)||n.schoolYear===null)){const a=el("div",undefined,"evidence");a.append(el("strong",String(n.topic||"Evidence")),el("p",String(n.kind||"")+" · "+String(n.period||"")+" · "+String(n.source||""),"muted"),el("p",String(n.text||"")));notes.append(a);}
 }
 function drawProgress(){
  const metrics=$("progressMetrics"),plot=$("progressPlot"),results=$("progressResults");for(const n of [metrics,plot,results])n.replaceChildren();
  const test=$("progressTest").value,rule=$("startRule").value,raw=$("progressOverride").value.trim(),ref=raw===""?referenceValue(test,$("includeApprox").checked)?.value??null:Number(raw),referenceValueForTest=Number.isFinite(ref)&&ref>=40&&ref<=160?ref:null,referenceProfile=similarityRefs(),tol=Number($("progressTolerance").value);
  const options={test,rule,reference:referenceValueForTest,referenceProfile,tolerance:tol,startYear:$("startYear").value,startCalendar:$("startCalendar").value,endYear:$("endYear").value,endCalendar:$("endCalendar").value};
  if((["below","within"].includes(rule)&&referenceValueForTest===null)||(rule==="profile"&&!Object.keys(referenceProfile).length)){
   $("progressSummary").textContent="Enter a comparable Sai reference score or choose Any recorded starting score.";return 0;
  }
  const dataProfiles=M.scoreProfiles(scoreRows),d=M.longitudinal(dataProfiles,options),a=d.selected,followed=a.filter(x=>x.last),allFollow=d.all.filter(x=>x.last),mean=rs=>rs.length?rs.reduce((s,r)=>s+r.change,0)/rs.length:null,fmtChange=v=>v===null?"—":(v>0?"+":"")+v.toFixed(1);
  const descriptor=rule==="any"?"Any starting score":rule==="profile"?"Mean absolute difference ≤ "+tol+" across "+Object.keys(referenceProfile).length+" reference tests":rule==="within"?"Within "+tol+" points of "+referenceValueForTest:"Starting score at or below "+referenceValueForTest;
  $("progressMode").value=$("similarityMode").value;$("progressSummary").textContent=test+" · "+descriptor+" · "+d.matchingObservations+" qualifying starting observations reduced to "+a.length+" distinct pupils. "+(reference?.assessmentSchoolYear===null?"Sai's test school year is unconfirmed; comparison is exploratory. ":"")+"Current cohort excluded. "+(rule==="profile"?"Missing reference dimensions exclude a baseline. ":"");
  metrics.append(metric("Matching pupils",a.length),metric("With measured follow-up",followed.length),metric("No measured follow-up",a.length-followed.length),metric("Mean change · matched",fmtChange(mean(followed))),metric("Mean change · all eligible ("+allFollow.length+")",fmtChange(mean(allFollow))));
  if(!a.length){plot.append(el("p","No recorded starting profiles match these controls. Try All years or widen the tolerance.","muted"));return 0;}
  const years=Math.max(1,...a.flatMap(r=>r.later.map(p=>M.profileCalendar(p)-M.profileCalendar(r.start)))),W=650,H=310,L=45,R=22,T=16,B=42,X=v=>L+v/years*(W-L-R),Y=v=>T+(160-v)/120*(H-T-B);
  const svg=svgNode("svg",{viewBox:"0 0 "+W+" "+H,role:"img","aria-label":"Observed longitudinal "+test+" scores"});
  for(let n=40;n<=160;n+=20)svg.append(svgNode("line",{x1:L,x2:W-R,y1:Y(n),y2:Y(n),class:n===100?"scoreNorm":"scoreGrid"}),svgNode("text",{x:L-7,y:Y(n)+4,"text-anchor":"end",class:"plotTick"},n));
  for(let n=0;n<=years;n++)svg.append(svgNode("text",{x:X(n),y:H-21,"text-anchor":"middle",class:"plotTick"},n===0?"Start":("+"+n+"y")));
  if(referenceValueForTest!==null){svg.append(svgNode("line",{x1:L,x2:W-R,y1:Y(referenceValueForTest),y2:Y(referenceValueForTest),class:"refCrosshair"}),svgNode("circle",{cx:X(0),cy:Y(referenceValueForTest),r:6,class:"saiDot"}));}
  const open=r=>openProfile(r.start);
  for(const r of a){const person=profilePerson(r.id),label=person?pupilLabel(person):r.id,pts=[r.start,...r.later],style=r.change===null?"trajectory missingTrajectory":r.change>=0?"trajectory improvingTrajectory":"trajectory decliningTrajectory",g=svgNode("g",{role:"button",tabindex:0,"aria-label":label+" · "+r.start.scores[test]+(r.last?" to "+r.last.scores[test]:" · no follow-up")});g.append(svgNode("title",{},label+" · "+pts.map(p=>M.profileCalendar(p)+": "+p.scores[test]).join(" · ")));
   if(pts.length>1)g.append(svgNode("polyline",{points:pts.map(p=>X(M.profileCalendar(p)-M.profileCalendar(r.start))+","+Y(p.scores[test])).join(" "),class:style}));
   for(const p of pts)g.append(svgNode("circle",{cx:X(M.profileCalendar(p)-M.profileCalendar(r.start)),cy:Y(p.scores[test]),r:3.5,class:r.change===null?"trajectoryPoint missingTrajectory":r.change>=0?"trajectoryPoint improvingTrajectory":"trajectoryPoint decliningTrajectory"}));
   g.addEventListener("click",()=>open(r));g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open(r);}});svg.append(g);
  }
  plot.append(svg,el("p","Green marker/dashed line: reference, blue: unchanged or increased follow-up score, purple: decreased score, grey: no follow-up. Tap a trajectory to open the pupil's history.","muted"));
  const table=el("table",undefined,"pupilTable comparisonTable"),head=el("thead"),tr=el("tr"),body=el("tbody");for(const label of ["Pupil","Start year / period","Start "+test,"Last year / period","Last "+test,"Change","PTM start → last","PTE start → last","Later reports"]){tr.append(el("th",label));}head.append(tr);
  const sr=el("tr",undefined,"saiRow");for(const v of ["Sai · reference","Test year "+(reference?.assessmentSchoolYear??"?"),refText(test),"—","—","—",refText("PTM"),refText("PTE"),"—"])sr.append(el("th",v));head.append(sr);table.append(head);
  const pair=(r,t)=>{const a=r.start.scores[t],b=r.last?.scores[t];return (a??"—")+" → "+(b??"—");};
  for(const r of [...a].sort((x,y)=>x.start.scores[test]-y.start.scores[test]||x.id.localeCompare(y.id))){const tr=el("tr"),td=el("td"),person=profilePerson(r.id),b=el("button",person?pupilLabel(person):r.id,"nameLink");b.onclick=()=>open(r);td.append(b);tr.append(td);const laterReports=person?.records.filter(x=>r.start.year!==null&&x.year!==null&&x.year>r.start.year).length??0;for(const v of [yearLabel(r.start.year)+" · "+M.profileCalendar(r.start),r.start.scores[test],r.last?yearLabel(r.last.year)+" · "+M.profileCalendar(r.last):"No follow-up",r.last?.scores[test]??"—",r.change===null?"—":(r.change>0?"+":"")+r.change,pair(r,"PTM"),pair(r,"PTE"),laterReports])tr.append(el("td",String(v)));body.append(tr);}
  table.append(body);const wrap=el("div",undefined,"tableScroll");wrap.append(table);results.append(wrap);return a.length;
 }
 function svgNode(tag,attrs={},content){const n=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(content!==undefined)n.textContent=content;return n;}
 function openProfile(profile){const x=profileMatch(profile);if(x)openDetail(x,"scores");}
 function drawSpatial(){
  const plot=$("scatterPlot"),nearest=$("nearestList"),gaps=$("referenceGaps"),point=$("pointDetails");for(const node of [plot,nearest,gaps,point,$("mapMetrics")])node.replaceChildren();
  const xt=$("axisX").value,yt=$("axisY").value,refs=refValues(),rx=refs[xt],ry=refs[yt],hasRef=Number.isFinite(rx)&&Number.isFinite(ry),radius=Number($("radius").value);
  const mapCal=$("mapCalendar").value,historical=profilesInFilter().filter(p=>mapCal==="all"||M.profileCalendar(p)===Number(mapCal)),current=mapCal==="all"?currentProfilesInFilter():[],all=[...historical,...current],complete=all.filter(p=>Number.isFinite(p.scores[xt])&&Number.isFinite(p.scores[yt])).map(p=>({...p,x:p.scores[xt],y:p.scores[yt],d:M.pairDistance(p.scores[xt],p.scores[yt],rx,ry)}));
  if(mapCal==="all")drawCurrentStrip($("currentAxisStrip"),[xt,yt]);else $("currentAxisStrip").replaceChildren();
  $("mapScope").textContent=(filter().year==="all"?"All historical school years":filter().year==="unknown"?"Unconfirmed school years":yearLabel(Number(filter().year)))+" · "+(mapCal==="all"?"All testing years":mapCal)+" · academic cohort "+filter().academic;drawMapTails(historical,xt,yt,rx,ry);
  const ranked=hasRef?[...complete].sort((a,b)=>a.d-b.d||a.id.localeCompare(b.id)):[],near=ranked.filter(p=>p.d<=radius);
  $("mapReference").textContent=hasRef?"Sai: "+xt+" "+refText(xt)+" · "+yt+" "+refText(yt)+(reference?" · CAT4 baseline "+referencePeriod()+".":""):"Enter or enable both selected reference scores to show the green Sai point and rank neighbours.";
  $("mapMetrics").append(metric("Historical plotted",complete.filter(p=>!p.current).length),metric("Current friends plotted",complete.filter(p=>p.current).length),metric("Missing either axis",all.length-complete.length));
  if(hasRef)$("mapMetrics").append(metric("Within "+radius+" SAS points",near.length));
  $("mapCoverage").textContent=complete.length+" of "+all.length+" assessment observations have both axis scores; the per-axis counts above include observations missing the other score. "+(filter().year==="all"?"Repeated testing years are separate observations. ":"")+"Equal score pairs overlap; tap a point to list every pupil at that location.";
  if(!complete.length&&!hasRef){plot.append(el("p","Load measured assessments to populate the plot.","muted"));return 0;}
  const loX=hasRef&&$("mapZoom").value==="near"?Math.max(40,Math.floor((rx-30)/10)*10):40,hiX=hasRef&&$("mapZoom").value==="near"?Math.min(160,Math.ceil((rx+30)/10)*10):160,loY=hasRef&&$("mapZoom").value==="near"?Math.max(40,Math.floor((ry-30)/10)*10):40,hiY=hasRef&&$("mapZoom").value==="near"?Math.min(160,Math.ceil((ry+30)/10)*10):160;
  const W=640,H=430,L=64,T=18,R=18,B=55,pw=W-L-R,ph=H-T-B,X=x=>L+(x-loX)/(hiX-loX)*pw,Y=y=>T+(hiY-y)/(hiY-loY)*ph;
  const svg=svgNode("svg",{viewBox:"0 0 "+W+" "+H,role:"group","aria-label":xt+" versus "+yt+" scatter plot"});
  const clip=svgNode("clipPath",{id:"scorePlotClip"});clip.append(svgNode("rect",{x:L,y:T,width:pw,height:ph}));const defs=svgNode("defs");defs.append(clip);svg.append(defs);
  for(let v=loX;v<=hiX;v+=10){svg.append(svgNode("line",{x1:X(v),y1:T,x2:X(v),y2:T+ph,class:v===100?"scoreNorm":"scoreGrid"}),svgNode("text",{x:X(v),y:H-B+16,"text-anchor":"middle",class:"plotTick"},v));}
  for(let v=loY;v<=hiY;v+=10){svg.append(svgNode("line",{x1:L,y1:Y(v),x2:W-R,y2:Y(v),class:v===100?"scoreNorm":"scoreGrid"}),svgNode("text",{x:L-8,y:Y(v)+4,"text-anchor":"end",class:"plotTick"},v));}
  svg.append(svgNode("rect",{x:L,y:T,width:pw,height:ph,class:"scoreOutline"}),svgNode("text",{x:L+pw/2,y:H-10,"text-anchor":"middle",class:"plotAxis"},xt+" (SAS)"),svgNode("text",{x:15,y:T+ph/2,transform:"rotate(-90 15 "+(T+ph/2)+")","text-anchor":"middle",class:"plotAxis"},yt+" (SAS)"));
  const points=svgNode("g",{"clip-path":"url(#scorePlotClip)"});svg.append(points);
  if(hasRef){points.append(svgNode("ellipse",{cx:X(rx),cy:Y(ry),rx:radius*pw/(hiX-loX),ry:radius*ph/(hiY-loY),class:"neighbourRing"}),svgNode("line",{x1:X(rx),y1:T,x2:X(rx),y2:T+ph,class:"refCrosshair"}),svgNode("line",{x1:L,y1:Y(ry),x2:W-R,y2:Y(ry),class:"refCrosshair"}));}
  const groups=new Map();for(const p of complete){if(p.x<loX||p.x>hiX||p.y<loY||p.y>hiY)continue;const k=p.x+"|"+p.y;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p);}
  const pointInfo=(list)=>{point.replaceChildren(el("h3",xt+" "+list[0].x+" · "+yt+" "+list[0].y));for(const p of list){const person=profilePerson(p.id),b=el("button",(person?pupilLabel(person):p.id)+(p.current?" · current, reported":"")+" · "+yearLabel(p.year)+" · "+p.academic+(p.d===null?"":" · distance "+p.d.toFixed(1)),"pointChoice");b.onclick=()=>openProfile(p);point.append(b);}};
  for(const list of groups.values()){const p=list[0],dot=svgNode("circle",{cx:X(p.x),cy:Y(p.y),r:Math.min(8,3.7+Math.log2(list.length)*1.3),class:list.some(x=>x.current)?"currentDot":p.d!==null&&p.d<=radius?"historicalDot closeDot":"historicalDot",tabindex:0,role:"button","aria-label":list.length+" observations: "+xt+" "+p.x+", "+yt+" "+p.y});dot.append(svgNode("title",{},list.map(r=>{const pp=profilePerson(r.id);return (pp?pupilLabel(pp):r.id)+" · "+r.academic;}).join("\n")));dot.addEventListener("click",()=>pointInfo(list));dot.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pointInfo(list);}});points.append(dot);}
  if(hasRef){const sai=svgNode("circle",{cx:X(rx),cy:Y(ry),r:7,class:"saiDot",tabindex:0,role:"button","aria-label":"Sai reference: "+rx+", "+ry});sai.append(svgNode("title",{},"Sai reference · "+refText(xt)+", "+refText(yt)));const activate=()=>{const overlapping=groups.get(rx+"|"+ry);if(overlapping){pointInfo(overlapping);point.prepend(el("p","Sai’s reference overlaps these historical observations.","referenceNotice"));}else point.replaceChildren(el("p","Sai · "+xt+" "+refText(xt)+" · "+yt+" "+refText(yt),"referenceNotice"));};sai.addEventListener("click",activate);sai.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();activate();}});points.append(sai);svg.append(svgNode("text",{x:Math.min(W-52,Math.max(L+8,X(rx)+10)),y:Math.max(T+13,Y(ry)-12),class:"saiPlotLabel"},"Sai"));}
  plot.append(svg);
  const legend=el("div",undefined,"plotLegend");for(const [cls,txt] of [["legendSai","Sai reference"],["legendNear","Within "+radius+" points"],["legendAll","Historical pupils"],["legendCurrent","Current friends (reported)"]]){const item=el("span"),marker=el("i",undefined,cls);item.append(marker,document.createTextNode(txt));legend.append(item);}plot.append(legend);
  if(groups.size<complete.length&&$("mapZoom").value==="near")$("mapCoverage").append(document.createTextNode(" Zoom hides points outside the displayed range; counts and ranking still cover the full cohort."));
  if(!hasRef)nearest.append(el("p","Both reference axis values are required.","muted"));
  else if(!ranked.length)nearest.append(el("p","No historical observations have both selected scores.","muted"));
  else{const table=el("table",undefined,"pupilTable"),head=el("thead"),h=el("tr"),body=el("tbody");for(const label of ["Pupil","Year / cohort",xt,yt,"Distance"]){h.append(el("th",label));}head.append(h);const sr=el("tr",undefined,"saiRow");for(const v of ["Sai · reference","Test year "+(reference?.assessmentSchoolYear??"?"),refText(xt),refText(yt),"0"])sr.append(el("th",String(v)));head.append(sr);table.append(head);
   for(const p of ranked.slice(0,10)){const tr=el("tr",undefined,p.current?"currentRow":undefined),td=el("td"),person=profilePerson(p.id),b=el("button",person?pupilLabel(person):p.id,"nameLink");b.onclick=()=>openProfile(p);td.append(b);tr.append(td);for(const v of [yearLabel(p.year)+" · "+p.academic,p.x,p.y,p.d.toFixed(1)])tr.append(el("td",String(v)));body.append(tr);}table.append(body);const wrap=el("div",undefined,"tableScroll");wrap.append(table);nearest.append(wrap,el("p","Top ten on these axes; every comparable observation is available in the score comparison table.","muted"));}
  for(const t of M.scoreTypes){const ref=referenceValue(t,$("includeApprox").checked),values=historical.map(p=>p.scores[t]).filter(Number.isFinite);if(!values.length)continue;const mean=values.reduce((s,v)=>s+v,0)/values.length,pos=ref?M.referencePosition(values,ref.value):null;const row=el("div",undefined,"gapRow"),lab=el("div");lab.append(el("strong",t),el("small","Historical mean "+mean.toFixed(1)+" · n="+values.length,"muted"));
   const chart=svgNode("svg",{viewBox:"0 0 240 25",role:"img","aria-label":t+" mean "+mean.toFixed(1)+(ref?", Sai "+refText(t):"")});chart.append(svgNode("line",{x1:10,x2:230,y1:12,y2:12,class:"scoreGrid"}),svgNode("line",{x1:120,x2:120,y1:3,y2:22,class:"scoreNorm"}));const gx=v=>10+(v-40)/120*220;chart.append(svgNode("circle",{cx:gx(mean),cy:12,r:5,class:"historicalDot closeDot"}));if(ref)chart.append(svgNode("circle",{cx:gx(ref.value),cy:12,r:5,class:"saiDot"}));row.append(lab,chart,el("div",ref?"Sai "+refText(t)+" · "+(ref.value-mean>=0?"+":"")+(ref.value-mean).toFixed(1)+" SAS · "+pos.toFixed(0)+"th sample percentile":"Sai —","gapValue"));gaps.append(row);}
  return complete.length;
 }
 function drawAssessmentExplorer(){
  const container=$("assessmentResults"),chart=$("passChart");container.replaceChildren();chart.replaceChildren();
  if(!assessments){$("assessmentSummary").textContent="No consolidated assessment archive loaded. Use the upload controls above.";return 0;}
  const pass=$("assessmentKind").value==="pass",y=$("assessmentYear").value,period=$("assessmentPeriod").value,gender=$("assessmentGender").value,q=$("assessmentSearch").value.trim().toLowerCase();
  const rows=(pass?assessments.passRows:assessments.glRows).filter(r=>(y==="all"||y==="unknown"&&r.schoolYear===null||String(r.schoolYear)===y)&&(gender==="all"||r.person.gender===gender)&&(!q||r.person.name.toLowerCase().includes(q)||r.person.id.toLowerCase().includes(q))&&(period==="all"||(pass?r.periods.includes(period):String(r.assessmentYear)===period))&&(pass||!$("assessmentMeasured").checked||Object.keys(r.scores).length));
  $("assessmentSummary").textContent=fmt(rows.length)+" "+(pass?"distinct PASS profiles":"GL assessment rows")+" · "+fmt(new Set(rows.map(r=>r.person.id)).size)+" assessment identities. Names with ambiguous register cohorts are kept separate.";
  const col=[["name","Pupil",r=>pupilLabel(r.person)],["gender","Gender",r=>r.person.gender],["schoolYear","Test school year",r=>r.schoolYear],["period",pass?"Source periods":"Assessment year",r=>pass?r.periods.join(" / "):r.assessmentYear],... (pass?M.passFields.map(([k,l])=>[k,l,r=>r.scores[k]]):M.scoreTypes.map(t=>[t,t,r=>r.scores[t]])),...(!pass?[["pteCat","PTE category",r=>r.pteCategory],["ptmCat","PTM category",r=>r.ptmCategory],["register","Register year",r=>r.registerYear],["form","Form",r=>r.form]]:[]),["status",pass?"Timing note":"Year confidence",r=>pass?r.dateStatus:r.yearStatus],["identity","Identity link",r=>r.person.identityStatus]];
  const selectedCol=col.find(c=>c[0]===assessmentSort.key)||col[0];
  rows.sort((a,b)=>{const av=selectedCol[2](a),bv=selectedCol[2](b);if(av==null&&bv!=null)return 1;if(bv==null&&av!=null)return -1;return (typeof av==="number"&&typeof bv==="number"?av-bv:String(av??"").localeCompare(String(bv??"")))*assessmentSort.dir||a.person.name.localeCompare(b.person.name);});
  if(pass&&rows.length){chart.append(el("h3","Average PASS factor values in selected profiles"));for(const [key,label] of M.passFields){const mean=rows.reduce((n,r)=>n+r.scores[key],0)/rows.length,line=el("div",undefined,"passFactor"),bar=document.createElement("progress");bar.max=100;bar.value=mean;line.append(el("span",label),bar,el("span",mean.toFixed(1)));chart.append(line);}chart.append(el("p","As-exported PASS values, not CAT4 SAS or measured attainment. Each distinct profile is one observation.","muted"));}
  if(!pass&&rows.length){const metrics=el("div",undefined,"metrics");for(const t of ["CAT4 overall","PTM","PTE"]){const v=M.stats(rows.filter(r=>Number.isFinite(r.scores[t])).map(r=>({score:r.scores[t]}))),tile=el("div",undefined,"metric");tile.append(el("strong",v.mean===null?"—":v.mean.toFixed(1)),el("span",t+" mean SAS · n="+v.n));metrics.append(tile);}chart.append(metrics);}
  if(!rows.length)return 0;
  const sc=el("div",undefined,"tableScroll"),table=el("table",undefined,"pupilTable"),head=el("thead"),tr=el("tr"),body=el("tbody");for(const [key,label] of col){const th=el("th"),b=el("button",label+(selectedCol[0]===key?(assessmentSort.dir===1?" ↑":" ↓"):""));th.setAttribute("aria-sort",selectedCol[0]===key?(assessmentSort.dir===1?"ascending":"descending"):"none");b.onclick=()=>{assessmentSort={key,dir:assessmentSort.key===key?-assessmentSort.dir:1};render();};th.append(b);tr.append(th);}head.append(tr);
  for(const r of rows){const line=el("tr");for(const [key,label,value] of col){const td=el("td"),v=value(r);if(key==="name"){const b=el("button",pupilLabel(r.person)+(r.person.identityStatus.startsWith("ambiguous")?" · register "+(r.person.registerYear??"?"):""),"nameLink");b.onclick=()=>{closeDetail();$("pupilTitle").textContent=pupilLabel(r.person)+" · assessments";const target=$("pupilBody");target.append(el("p",r.person.identityStatus,"muted"));scoreTrend(r.person,target);assessmentHistory(r.person,target);if(r.person.records.length)target.append(details("Linked historical reports",r.person.records));$("pupilDetail").showModal();};td.append(b);}else td.textContent=key==="schoolYear"?(v===null?"Unclear":yearLabel(v)):String(v??"—");line.append(td);}body.append(line);}
  table.append(head,body);sc.append(table);container.append(sc);return rows.length;
 }
 function updateAssessmentPeriods(){const s=$("assessmentPeriod"),pass=$("assessmentKind").value==="pass";s.replaceChildren(new Option("All periods","all"));for(const period of pass?["Spring 2020","Autumn 2020","Summer 2021","Autumn 2021","Autumn 2022"]:["2019","2020","2021"])s.append(new Option(period,period));}
 function buildChoices(){const container=$("themeChoices");for(const t of M.themes){const b=el("button",t.label);b.type="button";b.title=t.desc;b.setAttribute("aria-pressed",String(selected.has(t.id)));b.onclick=()=>{selected.has(t.id)?selected.delete(t.id):selected.add(t.id);b.setAttribute("aria-pressed",String(selected.has(t.id)));render();};container.append(b);$("exploreTheme").append(new Option(t.label,t.id));}}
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
   let ranked=rows.map(mk).sort((a,b)=>b.matched.length-a.matched.length||b.records.length-a.records.length||a.p.id.localeCompare(b.p.id));
   $("compareSummary").textContent=selected.size?fmt(ranked.filter(x=>x.matched.length).length)+" of "+fmt(ranked.length)+" pupils mention at least one selected theme; all are shown. "+(y===null?"Select a school year for age-aligned matching.":"Comparison is limited to "+yearLabel(y)+".")+" Ties favour greater report coverage, not greater ability.":"Choose at least one theme.";
   if($("compareMethod").value==="scores"){
    const refs=similarityRefs(),hasReportFilter=f.term!=="all"||!!f.query.trim();
    ranked=[...profilesInFilter(),...(!hasReportFilter?currentProfilesInFilter():[])].map(r=>profileMatch(r,true)).filter(x=>x&&(!hasReportFilter||x.records.length)).map(x=>({...x,distance:M.scoreDistance(x.profile.scores,refs)}));
    const n=ranked.filter(x=>x.distance!==null).length;
    $("compareSummary").textContent=ranked.length+" assessment observations · "+n+" have all "+Object.keys(refs).length+" selected reference dimensions ("+$("similarityMode").selectedOptions[0].text+"). All observations shown; incomplete profiles sort last. Mean absolute SAS difference; smaller is closer. "+(f.year==="all"?"Multiple school years may include the same pupil more than once. ":"")+(!Object.keys(refs).length?"Enter reference scores to calculate distances. ":"")+(reference?.assessmentSchoolYear===null?"Sai’s actual test school year is unconfirmed; comparison is exploratory.":reference?"CAT4 baseline: "+referencePeriod()+". "+(f.year===String(reference.assessmentSchoolYear)?"Same school year; historical testing dates may differ.":"Different or mixed school years: exploratory only."):"");
   }
   tableView($("matches"),ranked,"compare");drawCurrentTable($("currentComparison"));count=ranked.length;
  }else if(view==="explore"){
   const t=$("exploreTheme").value,q=$("pupilQuery").value.trim().toLowerCase();
   const filtered=rows.filter(x=>!q||x.p.id.toLowerCase().includes(q)||x.p.name.toLowerCase().includes(q)).map(x=>({...x,records:x.records.filter(r=>!t||r.hits[t])})).filter(x=>x.records.length);
   tableView($("reports"),filtered.map(mk),"explore");count=filtered.length;
  }else if(view==="pair"){drawPair();
  }else if(view==="progress"){count=drawProgress();
  }else if(view==="spatial"){count=drawSpatial();
  }else if(view==="charts"){
   drawCharts(rows);count=0;
  }else if(view==="assessments"){count=drawAssessmentExplorer();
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
  $("columnSettings").hidden=["charts","assessments","spatial","progress","pair"].includes(view);$("resultFooter").hidden=["charts","spatial","progress","pair"].includes(view);$("shown").textContent="All "+count+((view==="assessments"||view==="compare"&&$("compareMethod").value==="scores")?" assessment observations":" pupils")+" shown";
 }
 buildChoices();
 renderColumns();
 $("resetColumns").onclick=()=>{layout=columns.map(c=>({id:c.id,visible:defaults.includes(c.id)}));sort=null;saveLayout();renderColumns();render();};
 $("closeDetail").onclick=closeDetail;$("pupilDetail").addEventListener("close",()=>{$("pupilTitle").textContent="Pupil reports";$("pupilBody").replaceChildren();});
 for(const t of M.scoreTypes)$("scoreType").append(new Option(t,t));$("scoreYear").append(new Option("All test school years","all"));for(let y=0;y<=8;y++){$("scoreYear").append(new Option(yearLabel(y),String(y)));$("assessmentYear").append(new Option(yearLabel(y),String(y)));}$("assessmentYear").append(new Option("Unclear year","unknown"));$("scoreYear").append(new Option("Unconfirmed school year","unknown"));$("scoreYear").value="all";updateAssessmentPeriods();
 for(const id of ["scoreType","scoreYear","scoreRef","scoreSplit","scoreCalendar"])$(id).addEventListener(id==="scoreRef"?"input":"change",render);
 $("bundleImport").onchange=()=>{const f=$("bundleImport").files[0];$("bundleImport").value="";void importAssessmentBundle(f);};$("saveAssess").onclick=saveAssessments;$("loadAssess").onclick=loadAssessments;
 $("assessmentKind").onchange=()=>{updateAssessmentPeriods();assessmentSort={key:"name",dir:1};render();};for(const id of ["assessmentYear","assessmentPeriod","assessmentSearch","assessmentGender","assessmentMeasured"])$(id).addEventListener(id==="assessmentSearch"?"input":"change",()=>{render();});
 $("compareMethod").onchange=()=>{sort=null;if($("compareMethod").value==="scores")$("referenceDetails").open=true;render();};for(const [id] of refFields)$(id).addEventListener("input",()=>{sort=null;updateReferenceNotice();render();});$("includeApprox").onchange=()=>{sort=null;render();};
 function changeView(name){document.querySelector('[data-view="'+name+'"]').click();}
 $("openSpatial").onclick=()=>changeView("spatial");$("openProgress").onclick=()=>changeView("progress");$("progressReference").onclick=()=>{changeView("compare");$("editReference").click();};
 $("sameAge").onclick=()=>{applyAssessmentScope();render();};$("mapSameAge").onclick=()=>{applyAssessmentScope();render();};$("similarityMode").onchange=()=>{sort=null;render();};$("progressMode").onchange=()=>{$("similarityMode").value=$("progressMode").value;sort=null;render();};$("mapAllYears").onclick=()=>{$("year").value="all";$("mapCalendar").value="all";clearReportScope();render();};$("mapYearFive").onclick=()=>{$("year").value="5";$("mapCalendar").value="all";clearReportScope();render();};
 for(const t of M.scoreTypes)$("progressTest").append(new Option(t,t));for(const id of ["startYear","endYear"])for(let y=0;y<=8;y++)$(id).append(new Option(yearLabel(y),String(y)));for(const id of ["progressTest","startYear","startCalendar","endYear","endCalendar","startRule","progressTolerance","progressOverride"])$(id).addEventListener(id==="progressOverride"?"input":"change",render);
 function progressPreset(year="all",calendar="all",endYear="all",endCalendar="all",rule="below"){$("progressTest").value="CAT4 overall";$("startYear").value=year;$("startCalendar").value=calendar;$("endYear").value=endYear;$("endCalendar").value=endCalendar;$("startRule").value=rule;$("progressOverride").value="";render();}
 $("progressAll").onclick=()=>progressPreset();$("progressFour").onclick=()=>progressPreset("4","2020","5","2021");$("progressSimilar").onclick=()=>progressPreset(reference?.assessmentSchoolYear==null?"all":String(reference.assessmentSchoolYear),"all","all","all","profile");$("progressSameAge").onclick=()=>progressPreset(reference?.assessmentSchoolYear==null?"all":String(reference.assessmentSchoolYear),"all",reference?.assessmentSchoolYear==null?"all":String(Math.min(8,reference.assessmentSchoolYear+1)),"all","below");$("editReference").onclick=()=>{$("referenceDetails").open=true;$("referenceDetails").scrollIntoView({block:"center"});};$("spatialReference").onclick=()=>{changeView("compare");$("editReference").click();};
 for(const id of ["axisX","axisY"])for(const t of M.scoreTypes)$(id).append(new Option(t,t));$("axisX").value="CAT4 overall";$("axisY").value="CAT4 quantitative";for(const id of ["axisX","axisY","radius","mapZoom","mapCalendar"])$(id).onchange=render;
 for(const [label,x,y] of [["Overall × quantitative","CAT4 overall","CAT4 quantitative"],["Maths × English","PTM","PTE"],["Quantitative × verbal","CAT4 quantitative","CAT4 verbal"],["CAT4 × maths","CAT4 overall","PTM"],["CAT4 × English","CAT4 overall","PTE"]]){const b=el("button",label);b.onclick=()=>{$("axisX").value=x;$("axisY").value=y;render();};$("mapPresets").append(b);}

 $("scoreImport").onchange=async()=>{const f=$("scoreImport").files[0];$("scoreImport").value="";if(!f||!active||!data)return;const token=epoch;
  try{if(f.size>5*1024*1024)throw Error("Assessment file exceeds 5 MB.");if(!(await verified())){if(token===epoch)lock("Sign in again.");return;}const text=await f.text();if(token!==epoch||!active)return;if(assessments)throw Error("Consolidated assessments already loaded; use the verified archive instead of mixing datasets.");const imported=M.importScores(text,data.pupils);scoreRows=imported.rows;$("scoreStatus").textContent=imported.rows.length+" measured scores imported · "+imported.unmatched+" unmatched/ambiguous names skipped · "+imported.duplicates+" duplicate rows ignored. This import is held in memory only.";render();}catch(e){if(active&&token===epoch)$("scoreStatus").textContent="Import failed: "+e.message+" Previous scores, if any, unchanged.";}
 };
 $("scoreTemplate").onclick=()=>{const url=URL.createObjectURL(new Blob(["pupil,schoolYear,academicYear,test,score\n"],{type:"text/csv"})),a=el("a");a.href=url;a.download="ofs-assessment-template.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};

 for(const t of M.themes){$("firstTheme").append(new Option(t.label,t.id));$("laterTheme").append(new Option(t.label,t.id));} $("firstTheme").value="support";$("laterTheme").value="independent";$("askCustom").onclick=()=>{question="custom";for(const x of $("presets").children)x.setAttribute("aria-pressed","false");render();};
 for(const q of qs){const b=el("button",q.title);b.setAttribute("aria-pressed",String(q.id===question));b.onclick=()=>{question=q.id;for(const x of $("presets").children)x.setAttribute("aria-pressed",String(x===b));render();};$("presets").append(b);}
 for(let y=0;y<=8;y++)$("pairYear").append(new Option(yearLabel(y),String(y)));for(const id of ["pairPupil","pairYear","pairTerm","pairSubject"])$(id).onchange=render;
 for(const b of document.querySelectorAll("[data-view]"))b.onclick=()=>{closeDetail();view=b.dataset.view;sort=null;for(const x of document.querySelectorAll("[data-view]"))x.setAttribute("aria-selected",String(x===b));for(const x of document.querySelectorAll(".view"))x.hidden=x.id!==view;render();};
 for(const id of ["year","term","academic","query","pupilQuery","exploreTheme","names","showCurrent"])$(id).addEventListener(["query","pupilQuery"].includes(id)?"input":"change",()=>{closeDetail();render();});
 $("reset").onclick=()=>{$("year").value="all";$("term").value="all";$("academic").value="all";$("query").value="";$("pupilQuery").value="";$("exploreTheme").value="";render();};
 
 window.addEventListener("storage",e=>{if(e.key==="app-monitor.admin-session.v2")lock("Shared sign-in changed. Sign in again.");});
 window.addEventListener("pagehide",()=>lock("Session hidden; reopen the archive after signing in."));
 window.addEventListener("pageshow",e=>{if(e.persisted){auth?.restoreSession();void (async()=>{if(await verified())unlock();})();}});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)void recheck();});
 setInterval(recheck,45000);
 (async()=>{if(auth?.restoreSession()&&await verified())unlock();else lock("Use your existing App Monitor passkey.");})();
})();
