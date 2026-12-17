// Original course styles live in isolated, noninteractive shadow trees.
// Only the reader's own buttons, links and progress handlers are interactive.
import {asset} from './cloud.js'
const cache=new WeakMap()
const safeTag=/^(div|section|article|header|main|span|a|button|picture|img|figure|h1|h2|h3|p|strong|em|b|i|small|ul|li|svg|g|path|line|rect|ellipse|polygon|polyline|circle|defs|filter|feTurbulence|feDisplacementMap|feGaussianBlur|feColorMatrix|linearGradient|radialGradient|stop|clipPath|mask|use)$/
async function prepare(data,art){
 const refs=new Map()
 const paths=new Set([...data.css.matchAll(/fs-([a-f0-9]{64})/g)].map(m=>'css-'+m[1]))
 for(const n of data.nodes){
  if(n.image)paths.add(n.image)
  for(const m of (n.style||'').matchAll(/fs-([a-f0-9]{64})/g))paths.add('css-'+m[1])
 }
 await Promise.all(Array.from({length:4},async()=>{
  while(paths.size){
   const k=paths.values().next().value;paths.delete(k)
   try{
    if(art[k])refs.set(k,await asset(art[k]))
    else if(data.inline?.[k])refs.set(k,URL.createObjectURL(new Blob([Uint8Array.from(atob(data.inline[k]),c=>c.charCodeAt(0))],{type:'image/svg+xml'})))
   }catch{}
  }
 }))
 function local(css){
  return css.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi,(all,quote,url)=>{
   if(/^#[\w-]+$/.test(url))return all
   const ref=refs.get(url.replace(/^fs-/,'css-'))
   if(ref)return 'url("'+ref+'")'
   if(/^data:image\/(svg\+xml|png|gif|webp|jpeg)[;,]/i.test(url)){
    try{
     let i=url.indexOf(','),head=url.slice(5,i),raw=url.slice(i+1)
     const content=head.includes('base64')?Uint8Array.from(atob(raw),x=>x.charCodeAt(0)):decodeURIComponent(raw)
     return 'url("'+URL.createObjectURL(new Blob([content],{type:head.split(';')[0]}))+'")'
    }catch{}
   }
   return 'none'
  })
 }
 const sheet=new CSSStyleSheet()
 sheet.replaceSync(local(data.css).replace(/:root\b/g,'html')+
  '\nhtml,body,main[data-fs]{display:contents!important} [data-frame]{display:block!important;position:absolute!important;inset:0!important;box-sizing:border-box!important;width:100%!important;height:100%!important;min-height:0!important;margin:0!important;pointer-events:none!important} [data-defs]{position:absolute!important;width:0!important;height:0!important}')
 function clone(id,svg=false){
  const n=data.nodes[id];if(!n||!safeTag.test(n.tag))return null
  svg=svg||n.tag==='svg'
  const e=svg?document.createElementNS('http://www.w3.org/2000/svg',n.tag):document.createElement(n.tag)
  for(const [k,v] of Object.entries(n.attrs)){
   if(/^(on|src|style|form|is$|action|name|target|tabindex)/i.test(k)||/href/i.test(k)&&!/^#[\w-]+$/.test(v))continue
   e.setAttribute(k,v)
  }
  if(n.style)e.style.cssText=local(n.style)
  if(n.tag==='img'){
   if(!refs.has(n.image))return null
   e.src=refs.get(n.image);e.alt=''
  }
  if(n.title?.length)n.title.forEach((line,i)=>{if(i)e.append(document.createElement('br'));e.append(line)})
  for(const child of n.kids){const item=clone(child,svg);if(item)e.append(item)}
  return e
 }
 return {sheet,clone}
}
export function renderOriginal(book,kind,parent,dark,section){
 const data=(dark&&book.presentation?.[section+'Dark'])||book.presentation?.[section],id=data?.roots?.[kind]
 if(id==null)return
 if(!cache.has(data))cache.set(data,prepare(data,book.art))
 const ticket=parent._ticket={}
 cache.get(data).then(({sheet,clone})=>{
  if(!parent.isConnected||ticket!==parent._ticket)return
  const original=clone(id);if(!original)return
  if(kind==='mast'&&(!original.querySelector('h1')?.textContent||!original.querySelector('img,svg')))return
  if(kind==='lamps'&&!original.querySelector('img,svg')&&!original.style.backgroundImage)return
  const host=document.createElement('div');host.className='original-'+kind;host.inert=true;host.setAttribute('aria-hidden','true')
  const shadow=host.attachShadow({mode:'open'});shadow.adoptedStyleSheets=[sheet]
  const html=document.createElement('html'),body=document.createElement('body'),main=document.createElement('main')
  for(const [el,classes] of [[html,data.html],[body,data.body]]){
   el.className=classes||''
   for(const c of ['dark','night','dark-mode','theme-dark'])el.classList.toggle(c,dark)
   for(const c of ['light','day','light-mode','theme-light'])el.classList.toggle(c,!dark)
   el.dataset.theme=el.dataset.mode=dark?'dark':'light'
  }
  shadow.append(html);html.append(body);main.dataset.fs='';body.append(main)
  for(const k of data.roots.defs||[]){const svg=clone(k);if(svg){svg.dataset.defs='';main.append(svg)}}
  if(kind==='frame')original.dataset.frame=''
  main.append(original);parent.querySelector(':scope > .original-'+kind)?.remove();parent.prepend(host)
  if(kind==='frame'){
   const visible=e=>['','::before','::after'].some(p=>{
    const cs=getComputedStyle(e,p||null)
    return cs.backgroundImage!=='none'||cs.borderImageSource!=='none'||parseFloat(cs.borderTopWidth)>0||cs.boxShadow!=='none'
   })
   if(!original.querySelector('svg path,svg rect,svg polygon,img')&&![original,...original.querySelectorAll('*')].some(visible))host.remove()
  }
 }).catch(()=>{})
}
export function typeset(book,section,parent){
 const type=book.presentation?.[section]?.type
 if(!type)return
 for(const [key,selector] of Object.entries({line:'.fr',text:'#lines p',translation:'.en',heading:'.reader h1',title:'.tile h3'})){
  if(!type[key])continue
  for(const el of parent.querySelectorAll(selector)){
   for(const prop of ['font-weight','font-style','letter-spacing','text-transform','font-size','line-height','font-family']){
    let value=type[key][prop]
    if(!value)continue
    if(prop==='font-family')value=value.replace(/["']?EB Garamond["']?/ig,'EB').replace(/Comico/g,'Comico,Pen')
    if(prop==='font-size'&&parseFloat(value)>36)continue
    if(prop==='line-height'&&parseFloat(value)>52)continue
    el.style.setProperty(prop,value)
   }
  }
 }
}
