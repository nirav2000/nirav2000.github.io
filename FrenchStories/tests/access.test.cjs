const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../access.js'),'utf8');
const marker='<script type="application/json" id="data">';
const layout='<!doctype html><html>'+marker+'__SNAPSHOT__</script><div id="results"></div></html>';
function build(){
 const events=new Map(), elements=new Map(), blobs=new Map(), revoked=[];
 let frame;
 const element=()=>({style:{},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},remove(){this.removed=true},contentWindow:{}});
 const document={getElementById(k){if(!elements.has(k))elements.set(k,element());return elements.get(k)},querySelector:()=>element(),createElement:()=>element(),body:{append(v){frame=v}},addEventListener(){}};
 const window={AppsPasskeyAuth:true,addEventListener:(k,f)=>events.set(k,f),removeEventListener:(k,f)=>{if(events.get(k)===f)events.delete(k)}};
 const context={document,window,AppsPasskeyAuth:{create:()=>({restoreSession:()=>false})},URL:{createObjectURL(b){const id='blob:test/'+blobs.size;blobs.set(id,b);return id},revokeObjectURL(id){revoked.push(id);blobs.delete(id)}},Blob,crypto:{randomUUID:()=> 'test-nonce'},location:{origin:'https://nirav2000.github.io'},AbortController,clearTimeout,clearInterval};
 vm.runInNewContext(source.replace(/\}\)\(\);\s*$/,'globalThis.expose={render,renderUpdate,hide,releaseFrameURL};})();'),context);
 return {api:context.expose,events,blobs,revoked,frame:()=>frame,emit:(message)=>events.get('message')?.(message)};
}
const snapshot=payload=>layout.replace('__SNAPSHOT__',JSON.stringify(payload).replaceAll('<','\\u003c'));
test('large private snapshot loads through a sandboxed Blob, preserves payload and waits for verified frame',async()=>{
 const t=build(),ctrl=new AbortController();
 const data={rows:[{profile_thumbnail:'data:image/webp;base64,'+'A'.repeat(22*1024*1024),description:'<test>'}]};
 const p=t.api.render(layout,snapshot(data),ctrl.signal);
 const frame=t.frame(),blob=t.blobs.get(frame.src);
 assert.ok(blob.size>22*1024*1024);
 assert.equal(frame.srcdoc,undefined);
 assert.equal(frame.sandbox,'allow-scripts allow-popups allow-popups-to-escape-sandbox');
 const html=await blob.text();
 const start=html.indexOf(marker)+marker.length;
 assert.equal(JSON.parse(html.slice(start,html.indexOf('</script>',start))).rows[0].description,'<test>');
 assert.ok(html.includes('test-nonce'));
 t.emit({source:{},origin:'null',data:{type:'fs-ready',nonce:'test-nonce'}});
 assert.ok(t.events.has('message'));
 t.emit({source:frame.contentWindow,origin:'https://nirav2000.github.io',data:{type:'fs-ready',nonce:'test-nonce'}});
 assert.ok(t.events.has('message'));
 t.emit({source:frame.contentWindow,origin:'null',data:{type:'fs-ready',nonce:'wrong'}});
 assert.ok(t.events.has('message'));
 t.emit({source:frame.contentWindow,origin:'null',data:{type:'fs-ready',nonce:'test-nonce'}});
 assert.equal(await p,false);
 t.api.releaseFrameURL();
 assert.deepEqual(t.revoked,[frame.src]);
});
test('saved dashboard fallback and lock dispose its Blob',async()=>{
 const t=build(),ctrl=new AbortController();
 const p=t.api.render(null,snapshot({rows:[]}),ctrl.signal);
 const frame=t.frame();
 t.emit({source:frame.contentWindow,origin:'null',data:{type:'fs-ready',nonce:'test-nonce'}});
 assert.equal(await p,true);
 t.api.hide('Locked');
 assert.ok(frame.removed);assert.deepEqual(t.revoked,[frame.src]);
});
test('aborted and malformed snapshots fail safely',async()=>{
 const t=build(),ctrl=new AbortController();
 assert.throws(()=>t.api.render(layout,'bad',ctrl.signal),/snapshot-format/);
 const p=t.api.render(layout,snapshot({rows:[]}),ctrl.signal);
 ctrl.abort();
 await assert.rejects(p,/timeout/);
 t.api.hide('Locked');
 assert.equal(t.blobs.size,0);
});


test('community update is displayed in a static opaque sandbox and removed on lock',async()=>{
 const t=build(),ctrl=new AbortController();
 const html='<!doctype html><title>French Stories · Community update</title><p>875 → 904</p>';
 const p=t.api.renderUpdate(html,ctrl.signal);
 const frame=t.frame(),blob=t.blobs.get(frame.src);
 assert.equal(frame.title,'Private community update');
 assert.equal(frame.sandbox,'');
 assert.equal(frame.referrerPolicy,'no-referrer');
 assert.equal(await blob.text(),html);
 frame.onload();
 assert.equal(await p,false);
 t.api.hide('Locked');
 assert.ok(frame.removed);
 assert.equal(t.blobs.size,0);
});
test('invalid or interrupted community updates do not display',async()=>{
 const t=build(),ctrl=new AbortController();
 assert.throws(()=>t.api.renderUpdate('<!doctype html><title>Wrong</title>',ctrl.signal),/update-format/);
 const p=t.api.renderUpdate('<!doctype html><title>French Stories · Community update</title>',ctrl.signal);
 ctrl.abort();
 await assert.rejects(p,/timeout/);
 t.api.hide('Locked');
 assert.equal(t.blobs.size,0);
});
