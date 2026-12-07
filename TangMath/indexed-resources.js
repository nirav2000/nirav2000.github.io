/* Tang Math adapter for the versioned shared resource library. No content or credentials in this file. */
(function(){
"use strict";
let module;
function load(){return module||(module=import("https://nirav2000.github.io/Apps/resource-storage/v1/index.mjs?v=1.0.1").catch(e=>{module=null;throw e}));}
async function create(getToken,isReady,{offline=false,onCacheError=()=>{}}={}){
 const {createResourceStorage}=await load();
 return createResourceStorage({baseUrl:"https://shared-resource-storage.nirav2000-github.workers.dev/resources/v1/",
 sessionKey:"tang-math:verified-owner-passkey",getToken,offlineEnabled:offline,canReadOffline:isReady,onCacheError});
}
window.TangIndexedResources={create};
})();
