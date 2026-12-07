function parseSnapshot(root){
 const obj=v=>v&&typeof v==="object"&&!Array.isArray(v);
 if(!obj(root)||!obj(root.data))throw Error("Invalid CBDFB snapshot");
 const url=s=>{const m=/^https?:\/\/([^\/?#]+)([^?#]*)/i.exec(typeof s==="string"?s:"");return m?{host:m[1].toLowerCase().replace(/:\d+$/,""),path:(m[2]||"/").replace(/\d{3,}/g,":id")}:{host:"",path:"(unknown)"}};
 const source=h=>h==="carbodybids.com"||h==="www.carbodybids.com"?"CarBodyBids":h==="gtm-msr.appspot.com"?"Google Tag Manager":"Other";
 const iso=s=>{if(typeof s!=="string")return null;const t=Date.parse(s);return Number.isFinite(t)?new Date(t).toISOString():null};
 const events=[],records=[],markers=[];
 const suspicious=new Set(["Bytes_Knight","nuclei","graphql","poc","context","jsapp","level","v1","v2","v3","v4","maliciousdata"]);
 for(const [key,v] of Object.entries(root.data)){if(!obj(v))continue;const time=iso(v.Date),u=url(v.URL);if(time)records.push({key,time,source:source(u.host),path:u.path,referrer:url(v.Referrer).host||"(direct/unknown)",conversion:v.Conversion===true,ad:typeof v.GCLID==="string"&&!!v.GCLID})}
 for(const [name,groups] of Object.entries(root)){if(name==="data"||name==="GCLID"||!obj(groups))continue;if(suspicious.has(name)||groups.id==="insecure-firebase-database")markers.push({label:groups.id==="insecure-firebase-database"?"Insecure database marker":name,count:groups.id==="insecure-firebase-database"?1:Object.keys(groups).length});
 for(const group of Object.values(groups)){if(!obj(group))continue;for(const v of Object.values(group)){if(!obj(v)||typeof v.uri!=="string")continue;const time=iso(v.Timestamp),u=url(v.uri);if(time)events.push({time,source:source(u.host),path:u.path,referrer:url(v.referrer).host||"(direct/unknown)",key:typeof v.keyRef==="string"?v.keyRef:""})}}}
 events.sort((a,b)=>a.time.localeCompare(b.time));records.sort((a,b)=>a.time.localeCompare(b.time));
 return {events,records,markers,mainCount:Object.keys(root.data).length,rootCount:Object.keys(root).length,gclidCount:obj(root.GCLID)?Object.keys(root.GCLID).length:0};
}

function filterRows(rows,f){return rows.filter(x=>(!f.source||x.source===f.source)&&(!f.from||x.time.slice(0,10)>=f.from)&&(!f.to||x.time.slice(0,10)<=f.to)&&(!f.search||(x.path+" "+x.referrer+" "+x.source).toLowerCase().includes(f.search.toLowerCase())))}

function counts(rows,key){const m=new Map();for(const r of rows){const k=key(r);m.set(k,(m.get(k)||0)+1)}return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))}
export {parseSnapshot,filterRows,counts};
