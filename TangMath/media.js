"use strict";
function classifyMedia(url,contentType,status){
 if(!((status>=200&&status<300)||status===304))return null;
 let u;try{u=new URL(url)}catch{return null}
 if(u.protocol!=="https:"||u.username||u.password)return null;
 const p=u.pathname.toLowerCase(),m=String(contentType||"").toLowerCase().split(";")[0].trim();
 let kind=p.endsWith(".m3u8")||/mpegurl/.test(m)?"HLS":p.endsWith(".mpd")||m==="application/dash+xml"?"DASH":p.endsWith(".mp4")||m==="video/mp4"?"MP4":p.endsWith(".webm")||m==="video/webm"?"WebM":null;
 if(!kind||/\.(m4s|ts|aac|m4a)(?:$|\/)/.test(p)||/(?:^|\/)(?:segment|chunk|fragment|part)[-_]?\d+(?:\.|\/|$)/.test(p))return null;
 const transient=!!(u.search||u.hash||/(?:token|signature|auth|session|credential|key-pair-id|policy)[=/]/i.test(u.pathname)||/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(u.pathname));
 return {kind,host:u.hostname,url:transient?null:u.href,restricted:transient,status};
}
function watchURL(value){try{const u=new URL(value);if(u.protocol!=="https:"||!["tangmath.com","www.tangmath.com","app.tangmath.com","beta.tangmath.com"].includes(u.hostname)||u.username||u.password)return null;if(/^\/vaplayer\/[0-9]{2}_[0-9]{3}m?\/?$/.test(u.pathname))return "https://tangmath.com"+u.pathname.replace(/\/$/,"");if(u.pathname==="/videos"&&/^[a-zA-Z0-9_-]{1,64}$/.test(u.searchParams.get("v")||""))return "https://tangmath.com/videos?v="+u.searchParams.get("v");return null}catch{return null}}
