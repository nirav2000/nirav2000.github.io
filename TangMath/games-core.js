/* Local game catalogue and verified private bundle contract. No publisher material in this file. */
(function(root){
'use strict';
const collection='rd-tang-math-games',manifestPath='game-catalogue.json',idRE=/^\d{1,10}$/,lessonRE=/^g[0-5]l(?:00[1-9]|0[1-9]\d|1[0-2]\d|13[0-5])$/,shaRE=/^[a-f0-9]{64}$/,maxBytes=32*1024*1024;
function idFromUrl(value){try{const u=new URL(value);return u.origin==='https://tangmath.com'&&u.pathname==='/tool'&&[...u.searchParams.keys()].length===1&&idRE.test(u.searchParams.get('preview_task_version')||'')?u.searchParams.get('preview_task_version'):null}catch{return null}}
function catalogue(data){
 if(data?.schema!=='tang-private-curriculum-v1'||!Array.isArray(data.grades))throw Error('Invalid private curriculum');
 const tasks=new Map(),lessons=new Map();let references=0;
 for(const g of data.grades)for(const u of g.units)for(const l of u.lessons){
  if(!lessonRE.test(l.code)||lessons.has(l.code)||!Array.isArray(l.games))throw Error('Invalid game lesson');
  lessons.set(l.code,{code:l.code,title:l.title,grade:l.grade,unit:u.title});
  for(const r of l.games){
   const id=String(r.taskId),label=r.label;if(!idRE.test(id)||idFromUrl(r.url)!==id||typeof label!=='string'||!label.trim())throw Error('Invalid task mapping');
   let item=tasks.get(id);if(!item){item={taskId:id,url:r.url,labels:[],lessons:[]};tasks.set(id,item)}
   if(!item.labels.includes(label))item.labels.push(label);
   if(!item.lessons.includes(l.code))item.lessons.push(l.code);
   references++;
  }
 }
 if(lessons.size!==810||tasks.size!==741||references!==810)throw Error('Game catalogue coverage changed; reconcile before launch');
 return {tasks,lessons,references,labels:new Set([...tasks.values()].flatMap(r=>r.labels)).size};
}
const assetMimes=new Set(['image/png','image/jpeg','image/gif','image/webp','image/avif','audio/mpeg','audio/ogg','audio/wav','font/woff2']);
function checkedEntry(index,path,bytes){const e=Object.hasOwn(index.entries,path)?index.entries[path]:null;return Number.isSafeInteger(bytes)&&bytes>0&&bytes<=maxBytes&&e&&e.type==='application/octet-stream'&&e.length===bytes&&Number.isSafeInteger(e.offset)&&e.offset>=0&&e.offset+bytes<=index.archiveSize}
function archive(data,index,tasks){
 const v2=data?.schema==='tang-local-games-v2';
 if((!v2&&data?.schema!=='tang-local-games-v1')||!Array.isArray(data.records)||index?.collection!==collection||!Number.isSafeInteger(index.archiveSize)||index.archiveSize<1||!index.entries)throw Error('Invalid local game manifest');
 const result=new Map();
 for(const r of data.records){
  const id=String(r.taskId),hash=r.sha256,path='games/'+hash+'.html';
  if(!tasks.has(id)||result.has(id)||!/^\d+(?:-es)?$/.test(String(r.gameId))||!shaRE.test(hash||'')||r.path!==path||r.verification!=='offline-launch'||!checkedEntry(index,path,r.bytes))throw Error('Invalid or unverified local game record: '+id);
  const assets=[],seen=new Set();let total=r.bytes;
  if(v2){if(!Array.isArray(r.assets)||r.assets.length>256)throw Error('Invalid asset list');
   for(const a of r.assets){const p='assets/'+a.sha256;if(!shaRE.test(a.sha256||'')||a.path!==p||seen.has(p)||!assetMimes.has(a.mime)||!checkedEntry(index,p,a.bytes))throw Error('Invalid local asset for task '+id);seen.add(p);total+=a.bytes;assets.push({path:p,sha256:a.sha256,bytes:a.bytes,mime:a.mime})}
  }
  if(total>maxBytes)throw Error('Game and shared assets exceed playback budget');
  result.set(id,{taskId:id,gameId:String(r.gameId),path,sha256:hash,bytes:r.bytes,assets});
 }
 return result;
}
function hydrate(html,assets,urls){
 if(typeof html!=='string')throw Error('Invalid game template');
 for(const a of assets){const token='__TANG_ASSET_'+a.sha256+'__',url=urls.get(a.sha256);if(!html.includes(token)||typeof url!=='string'||!url.startsWith('data:'+a.mime+';base64,'))throw Error('Unresolved game asset');html=html.replaceAll(token,()=>url)}
 if(/__TANG_ASSET_[a-f0-9]{64}__/.test(html))throw Error('Unlisted game asset');
 return html;
}
function route(taskId,lesson){if(!idRE.test(String(taskId)))throw Error('Invalid game task');return 'Games.html?v=1.9.8&task='+taskId+(lessonRE.test(lesson||'')?'&lesson='+lesson:'')}
const policy="default-src 'none'; script-src 'unsafe-inline' data: blob:; style-src 'unsafe-inline' data: blob:; img-src data: blob:; media-src data: blob:; font-src data: blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'; worker-src 'none'";
function isolatedDocument(html){if(typeof html!=='string'||!html.trim())throw Error('Empty game document');if(/<meta\b[^>]*http-equiv\s*=\s*["']?\s*refresh\b/i.test(html))throw Error('Unexpected redirect in local game');return '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'"><meta name="referrer" content="no-referrer">'+html.replace(/^\s*<!doctype[^>]*>/i,'')}
function completed(data,gameId){if(data==='tm:gameCompleted')return true;if(!data||typeof data!=='object'||data.type!=='tm:gameCompleted'||data.completed===false||data.payload?.completed===false)return false;const actual=data.game_id??data.gameID??data.payload?.game_id??data.payload?.gameID;return actual==null||String(actual)===String(gameId)}
root.TangGames=Object.freeze({collection,manifestPath,catalogue,archive,hydrate,route,isolatedDocument,completed,idFromUrl,maxBytes});
})(globalThis);
