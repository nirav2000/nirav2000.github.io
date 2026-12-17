import {parseSnapshot,filterRows,counts} from "./model.mjs?v=1";
const API="https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor",PRIVATE="https://cbdfb-private.nirav2000-github.workers.dev/snapshot";
const SIZE=19305844,HASH="1ee6b8ee3921f2af21e7c2f3289523508acd7f0f5cc89f209ad2ed6906762989";
const $=id=>document.getElementById(id),set=(id,s)=>{$(id).textContent=s};
const auth=window.AppsPasskeyAuth?.create({baseUrl:API,approvalScope:'cbdfb',approvalButton:$("login"),sessionStoreKey:"app-monitor.admin-session.v2"});
let active=false,epoch=0,raw=null,data=null,abort=null;
function el(tag,t){const n=document.createElement(tag);if(t!==undefined)n.textContent=String(t);return n}
function lock(msg="Sign in with your passkey."){
 active=false;epoch++;abort?.abort();raw=null;data=null;for(const id of ["metrics","years","paths","refs","months","markers","latest"])$(id).replaceChildren();
 $("file").value="";$("viewer").hidden=true;$("analysis").hidden=true;$("save").hidden=true;$("lock").hidden=true;$("gate").hidden=false;set("status","");set("gateStatus",msg);
}
async function verify(){if(!auth)throw Error("Shared passkey SDK unavailable");const d=await auth.validateSession();if(!d?.ok||!['passkey','device'].includes(d.method)||!Number.isFinite(Date.parse(d.expiresAt))||Date.parse(d.expiresAt)<=Date.now())throw Error("Active administrator passkey required");return d}
async function guard(){if(!active)throw Error("Viewer locked");const e=epoch;try{await verify()}catch(err){lock("Session expired or could not be verified.");throw err}if(e!==epoch||!active)throw Error("Viewer locked");return e}
function unlock(){$("gate").hidden=true;$("viewer").hidden=false;$("lock").hidden=false;active=true;set("status","Load the private archive or open the original JSON.")}
function error(e){if(active)set("status",e?.message||"Archive unavailable")}
async function signIn(){$("login").disabled=true;try{if(!auth)throw Error();await auth.passkeyLogin();await verify();unlock();await remote()}catch(e){if(!active)lock("Passkey sign-in failed. Check App Monitor.");else error(e)}finally{$("login").disabled=false}}
$("login").addEventListener("click",signIn);$("lock").addEventListener("click",()=>lock());
async function accept(b,e,source){if(!active||e!==epoch)return;const h=[...new Uint8Array(await crypto.subtle.digest("SHA-256",b))].map(x=>x.toString(16).padStart(2,"0")).join("");if(b.byteLength!==SIZE||h!==HASH)throw Error("This is not the exact original JSON archive (fingerprint mismatch).");
 const parsed=parseSnapshot(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(b)));if(!active||e!==epoch)return;raw=b;data=parsed;$("analysis").hidden=false;$("save").hidden=source==="private storage";set("status","Original archive verified · "+source);render()}
async function remote(){const e=await guard();abort?.abort();abort=new AbortController();set("status","Checking private archive…");try{const r=await fetch(PRIVATE,{headers:auth.authHeaders(),credentials:"omit",cache:"no-store",signal:abort.signal});if(!r.ok){if(active&&e===epoch)set("status","Private archive not connected (HTTP "+r.status+"). Open the original JSON instead.");return}if(Number(r.headers.get("Content-Length")||SIZE)!==SIZE)throw Error("Unexpected archive size");await accept(await r.arrayBuffer(),e,"private storage")}catch(err){if(active&&e===epoch&&err.name!=="AbortError")set("status","Private archive unavailable. Open the original JSON locally.")}}
$("load").addEventListener("click",()=>remote().catch(error));
$("file").addEventListener("change",async()=>{const f=$("file").files[0];if(!f)return;try{const e=await guard();abort?.abort();if(f.size!==SIZE)throw Error("Select the original 19,305,844-byte JSON export.");await accept(await f.arrayBuffer(),e,"local file")}catch(e){error(e)}finally{$("file").value=""}});
$("save").addEventListener("click",async()=>{if(!raw||!confirm("Store a private copy of this original archive for your other devices? This does not publish it to GitHub or change Firebase."))return;try{const e=await guard();$("save").disabled=true;const r=await fetch(PRIVATE,{method:"PUT",headers:{...auth.authHeaders(),"Content-Type":"application/json"},body:raw,credentials:"omit",cache:"no-store"});if(!r.ok)throw Error("Private save failed (HTTP "+r.status+"). Local file unchanged.");if(active&&epoch===e){$("save").hidden=true;set("status","Original snapshot saved in private storage.")}}catch(e){error(e)}finally{$("save").disabled=false}});
const fmt=n=>n.toLocaleString("en-GB");
function table(id,headers,rows){const t=el("table"),h=el("thead"),tr=el("tr");headers.forEach(v=>tr.append(el("th",v)));h.append(tr);t.append(h);const b=el("tbody");for(const row of rows){const r=el("tr");row.forEach(v=>r.append(el("td",v)));b.append(r)}if(!rows.length){const r=el("tr"),d=el("td","No matching records");d.colSpan=headers.length;r.append(d);b.append(r)}t.append(b);$(id).replaceChildren(t)}
function render(){if(!active||!data)return;
 const f=Object.fromEntries(["source","from","to","search"].map(id=>[id,$(id).value.trim()])),ev=filterRows(data.events,f),rec=filterRows(data.records,f),m=[["Page events",fmt(ev.length)],["Tracking keys",fmt(new Set(ev.map(x=>x.key).filter(Boolean)).size)],["Dated main records",fmt(rec.length)],["Conversion flags",fmt(rec.filter(x=>x.conversion).length)],["First event",ev[0]?.time.slice(0,10)||"—"],["Last event",ev.at(-1)?.time.slice(0,10)||"—"]];
 $("metrics").replaceChildren(...m.map(([k,v])=>{const n=el("div");n.append(el("span",k),el("strong",v));return n}));
 const years=counts(ev,x=>x.time.slice(0,4)).sort((a,b)=>a[0].localeCompare(b[0])),max=Math.max(1,...years.map(x=>x[1]));
 $("years").replaceChildren(...years.map(([y,n])=>{const b=el("div");b.className="bar";const p=el("progress");p.max=max;p.value=n;p.setAttribute("aria-label",y+" "+n+" events");b.append(el("span",y),p,el("span",fmt(n)));return b}));if(!years.length)$("years").append(el("p","No matching events"));
 table("paths",["Page","Events"],counts(ev,x=>x.path).slice(0,25).map(([a,b])=>[a,fmt(b)]));
 table("refs",["Referrer","Events"],counts(ev.filter(x=>!["carbodybids.com","www.carbodybids.com","gtm-msr.appspot.com"].includes(x.referrer)),x=>x.referrer).slice(0,25).map(([a,b])=>[a,fmt(b)]));
 const months=new Map();for(const x of ev){const k=x.time.slice(0,7),a=months.get(k)||[0,0,0];a[0]++;months.set(k,a)}for(const x of rec){const k=x.time.slice(0,7),a=months.get(k)||[0,0,0];a[1]++;if(x.conversion)a[2]++;months.set(k,a)}
 table("months",["Month","Events","Main records","Flags"],[...months].sort((a,b)=>b[0].localeCompare(a[0])).map(([k,a])=>[k,...a.map(fmt)]));
 const mark=new Map();for(const x of data.markers)mark.set(x.label,(mark.get(x.label)||0)+x.count);table("markers",["Marker","Entries"],[...mark].sort().map(([k,n])=>[k,fmt(n)]));
 table("latest",["UTC time","Source","Page","Referrer"],ev.slice(-100).reverse().map(x=>[x.time,x.source,x.path,x.referrer]));
}
for(const id of ["source","from","to","search"])$(id).addEventListener("input",render);$("reset").addEventListener("click",()=>{for(const id of ["source","from","to","search"])$(id).value="";render()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&active)guard().catch(()=>{})});setInterval(()=>{if(active)guard().catch(()=>{})},60000);window.addEventListener("pagehide",()=>lock());
(async()=>{if(!auth){lock("Shared passkey library unavailable.");return}try{if(auth.restoreSession()){await verify();unlock();await remote()}}catch{lock("Sign in with your App Monitor passkey.")}})();
