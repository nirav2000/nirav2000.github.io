import {renderOriginal,typeset} from './presentation.js'
function sourceSection(){return ({books:'Stories',reading:'Reading',dialogues:'Dialogues',cards:'Flashcards'})[document.body.dataset.page]}
function decorate(kind,parent){
 const section=sourceSection()
 renderOriginal(book,kind,parent,document.body.classList.contains('dark'),kind==='lamps'&&book.presentation?.[section]?.roots?.lamps==null&&book.presentation?.[section+'Dark']?.roots?.lamps==null?'Stories':section)
}
import {approve,coverage,verify,latest,catalog,asset,status,connect,push,pin,local} from './cloud.js'
const $=q=>document.querySelector(q),main=$('#main'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const button=(text,fn,cl='')=>{const b=document.createElement('button');b.textContent=text;b.onclick=fn;b.className=cl;return b}
const el=(tag,cl='',text='')=>{let e=document.createElement(tag);e.className=cl;e.textContent=text;return e}
let book,tab='books',filter='All',query='',level='',toastTimer,sending,seq=0,player,voice,mode='slow',rate=1,continuous=false
let state=local?JSON.parse(localStorage.getItem('frenchstories-v1')||'{}'):{}
let unlocked=false,revision='',busy=false
function saveState(){if(local)localStorage.setItem('frenchstories-v1',JSON.stringify(state))}
window.fsMerge=changes=>{
 if(!local)return
 for(const [k,x] of Object.entries(changes))if(!state[k]||state[k].t<x.t)state[k]=x
 saveState()
}

const get=(key,fallback)=>state[key]?.v??fallback
function notify(message){clearTimeout(toastTimer);$('#toast').textContent=message;toastTimer=setTimeout(()=>$('#toast').textContent='',4000)}
function store(key,v){state[key]={v,t:Date.now()};saveState();clearTimeout(sending);sending=setTimeout(sync,1200)}
async function sync(){try{const other=await push(state);for(const [k,x] of Object.entries(other||{}))if(x.t>(state[k]?.t||0))state[k]=x;saveState();$('#sync').textContent=status()}catch{$('#sync').textContent='Sync pending';notify('Progress sync pending. Keep this tab open.')}}
function stop(){seq++;continuous=false;if(player){player.pause();player=null}if(voice){speechSynthesis.cancel();voice=null}if($('#listen'))$('#listen').textContent='▷ Listen'}
async function play(line,end,synthetic=false){
 const ticket=++seq
 if(player)player.pause()
 if(voice){speechSynthesis.cancel();voice=null}
 const done=()=>{if(ticket===seq)end?.()}
 const fail=()=>{if(ticket===seq){stop();notify('Audio unavailable. Try saving this lesson while online.')}}
 const a=typeof line.audio==='string'?{original:line.audio}:line.audio||{}
 const take=[mode,'original','normal','slow'].find(k=>a[k])
 const file=a[take],cue=line.cues?.[take]
 if(synthetic){
  if(!window.speechSynthesis)return notify('No speech voice on this browser.')
  voice=new SpeechSynthesisUtterance(line.fr);voice.lang='fr-FR';voice.rate=rate;voice.onend=done;voice.onerror=fail;speechSynthesis.speak(voice);return
 }
 if(!file){stop();return notify('No matched recording. Choose device voice to hear this line.')}
 try{const src=await asset(file);if(ticket!==seq)return
  const current=player=new Audio(src)
  current.playbackRate=rate;current.onended=done;current.onerror=fail
  if(cue)current.currentTime=cue[0]
  await current.play()
  if(cue){
   const check=()=>{
    if(ticket!==seq||current.paused)return
    if(current.currentTime>=cue[1]){current.pause();current.onended=null;done()}
    else setTimeout(check,25)
   }
   check()
  }
 }catch{fail()}
}
function dialog(html){$('#inside').innerHTML=html;$('#pop').showModal();return $('#inside')}
function change(name){stop();tab=name;document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===name));window.scrollTo(0,0);({books,cards,words,audit})[name]()}
function addCard(fr,en,audio='',cues={}){const id='personal:'+fr+'|'+en;store(id,{fr,en,audio,cues});notify('Added to practice')}
const personal=()=>Object.entries(state).filter(([k,x])=>k.startsWith('personal:')&&x.v).map(([,x])=>x.v)
const available=()=>book.lessons.filter(l=>l.lines.length)
let section='Stories'
const flag='<span class="flag" aria-label="French flag"></span>'
function picture(name,cls=''){
 const im=el('img',cls);im.alt='';im.hidden=true
 const path=book.art?.[name]
 if(path)asset(path).then(src=>{im.onload=()=>im.hidden=false;im.src=src}).catch(()=>{})
 return im
}
function theme(){
 const dark=document.body.classList.contains('dark'),root=$('#art'),toggle=$('#night')
 root._ticket=null;root.replaceChildren();toggle.replaceChildren(picture(dark?'switch-sun2.webp':'switch-moon2.webp'),dark?'Light':'Dark')
 toggle.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode')
 if(['reading','books'].includes(document.body.dataset.page)){
  const prefix=dark?'d-cream/':'d/'
  const wall=el('div','wall')
  for(const name of Object.keys(book.art||{}).filter(n=>n.startsWith(prefix)).sort().slice(0,40))wall.append(picture(name))
  root.append(wall)
  if(!dark){
   const sun=picture('sun.webp','sun');root.append(sun)
   if(!book.art?.['sun.webp'])root.append(el('span','sun sketch','☀'))
   if(document.body.dataset.page==='reading')root.append(picture('cloudw.webp','sky'))
  }else{
   const lamps=el('div','lamps')
   for(const n of ['teal','cage','cone','saucer','brass','blackcage','cone','teal']){
    const cord=el('div');cord.append(picture('lamps/'+n+'.png'));lamps.append(cord)
   }root.append(lamps);decorate('lamps',root)
  }
 }
}
function stage(type){
 document.body.dataset.page=type;theme()
 const d=type==='dialogues',c=type==='cards'
 if(!['books','dialogues','cards'].includes(type))return
 const head=el('section','mast')
 head.innerHTML='<div class="portraits"></div><div class="banner"><h1>'+(c?'Flashcards':'The<br>'+(d?'Dialogues':'Stories')+'<br>Library')+' '+flag+'</h1><div class="mascot"></div></div><nav id="nav"></nav>'
 if(d)for(const name of ['noeud','canotier','chat','brune','moustache'])head.querySelector('.portraits').append(picture(name+'.webp'))
 head.querySelector('.flag').append(picture('flag.png'))
 const mascot=head.querySelector('.mascot')
 if(c)mascot.append(picture('fca-rocket.webp'))
 else if(d)mascot.append(picture('sun-lib.webp','day'),picture('lamp-lib-dark.webp','night'))
 else mascot.append(picture('cloudw.webp','little day'),picture('girl.webp','day'),picture('ghost.webp','night'))
 for(const [label,id] of [['The Stories Library','books'],['The Dialogues Library','dialogues'],['Flashcards','cards']]){
  const b=button(label,()=>{section=id==='dialogues'?'Dialogues':'Stories';filter='All';query='';level='';change(id==='cards'?'cards':'books')})
  b.dataset.tab=id;b.setAttribute('aria-pressed',id===type);head.querySelector('nav').append(b)
 }
 main.prepend(head);decorate('mast',head.querySelector('.banner'))
}
function counts(){
 const row=el('div','counts')
 for(const label of ['New','Familiar','Learned','Known']){
  const b=button('',()=>change('words'),'counter')
  const n=Object.entries(state).filter(([k,x])=>k.startsWith('word:')&&x.v?.label===label).length
  b.append(el('span','',label),el('strong','',n));row.append(b)
 }
 row.append(wordSwitch());return row
}
function wordSwitch(){
 const b=button('Word count',()=>{store('wc',!get('wc',true));refresh()},'switch')
 function refresh(){b.setAttribute('aria-pressed',get('wc',true));document.body.classList.toggle('noCount',!get('wc',true))}
 refresh();return b
}
function books(){
 const d=section==='Dialogues'
 main.innerHTML='<div id="levels"></div><div id="shelves"></div><div class="actions" id="tools"><input type="search" placeholder="Find a title or phrase" id="q" aria-label="Search library"><small id="count"></small></div>'
 stage(d?'dialogues':'books');$('#levels').before(counts())
 const list=available().filter(x=>x.group===section).sort((a,b)=>(a.order??0)-(b.order??0))
 $('#q').value=query;$('#q').oninput=e=>{query=e.target.value;draw()}
 for(const value of ['',...new Set(list.map(l=>l.level).filter(Boolean))]){
  const b=button(value||'All '+section.toLowerCase(),()=>{level=value;filter='All';draw()})
  b.dataset.level=value;$('#levels').append(b)
 }
 for(const k of ['Bookmarks','Finished'])$('#tools').append(button(k,()=>{filter=filter===k?'All':k;level='';draw()}))
 const last=list.find(x=>x.id===get('last'))
 if(last)$('#tools').append(button('Resume',()=>reader(last)))
 function draw(){
  const shelves=$('#shelves');shelves.replaceChildren()
  document.querySelectorAll('#levels button').forEach(b=>b.setAttribute('aria-pressed',level===b.dataset.level&&filter==='All'))
  document.querySelectorAll('#tools button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===filter))
  const shown=list.filter(l=>(filter==='All'||filter==='Bookmarks'&&get('mark:'+l.id)!=null||filter==='Finished'&&get('done:'+l.id))&&(!level||level===l.level)&&(!query||[l.title,l.collection,...l.lines.map(x=>x.fr+' '+x.en)].join(' ').toLowerCase().includes(query.toLowerCase())))
  $('#count').textContent=shown.length+' of '+list.length
  let groups=new Map()
  for(const l of shown){
   const name=l.level||section;if(!groups.has(name))groups.set(name,new Map())
   const key=l.collection||l.id,group=groups.get(name)
   if(!group.has(key))group.set(key,[]);group.get(key).push(l)
  }
  for(const [name,entries] of groups){
   const grid=el('div','grid');shelves.append(el('h2','',name),grid)
   for(const parts of entries.values()){
    const l=parts[0],card=el('section','bookcard'),open=x=>reader(x,filter==='Bookmarks'?get('mark:'+x.id):undefined)
    const b=button('',()=>open(l),'tile');b.append(el('small','',name.replace(/live story replays/i,'Live replay')),el('h3','',l.collection||l.title));card.append(b)
    if(l.collection){const bar=el('div','parts');for(const x of parts)bar.append(button(x.part,()=>open(x)));card.append(bar)}
    const check=button('',()=>{const done=parts.every(x=>get('done:'+x.id));for(const x of parts)store('done:'+x.id,!done);draw()},'complete')
    const done=parts.every(x=>get('done:'+x.id));check.textContent=done?'✓':'';check.setAttribute('aria-pressed',done);check.title=done?'Reopen':'Mark completed';check.setAttribute('aria-label',check.title+' '+(l.collection||l.title))
    const save=button('⤓',async()=>{save.disabled=true;try{for(const x of parts)await pin(x);save.textContent='✓';notify('Saved on device')}catch{notify('Could not save all available files.')}finally{save.disabled=false}},'download')
    save.title='Download to read offline';save.setAttribute('aria-label',save.title+' '+(l.collection||l.title));card.append(check);if(local)card.append(save);grid.append(card);decorate('frame',card);typeset(book,sourceSection(),card)
   }
  }
  if(!shown.length)shelves.append(el('p','',list.length?'No matches.':'Sync course to add '+section.toLowerCase()+'.'))
 }draw()
}
function vocab(word,context){
 let w=word.toLowerCase().replaceAll('’',"'"),record=get('word:'+w,{}),meaning=record.en||book.words[w]||''
 const d=dialog(`<h2 lang="fr">${esc(word)}</h2><p>${esc(context.fr)}</p><p class="en">${esc(context.en)}</p><label>Word meaning <input id="meaning" value="${esc(meaning)}" placeholder="Add a meaning"></label><p><small>${meaning?'Saved vocabulary':'No exact glossary match. The translation above is for the sentence.'}</small></p><div class="actions"></div>`)
 const bar=d.querySelector('.actions');bar.append(button('Device voice',()=>{stop();play({fr:word},null,true)}))
 for(const label of ['New','Familiar','Learned','Known']){
  bar.append(button(label,()=>{store('word:'+w,{word,en:$('#meaning').value.trim(),label,context});$('#pop').close();document.querySelectorAll('.word').forEach(b=>{if(b.textContent===word)b.dataset.lv=label})},record.label===label?'primary':''))
 }
}
function reader(l,start){
 stop();window.scrollTo(0,0);store('last',l.id)
 let i=Math.max(0,Math.min(start??get('at:'+l.id,0),l.lines.length-1)),show=false
 main.innerHTML=`<div class="reader"><div class="row"><button class="bare" id="brand">Learn French with Stories</button><small>${esc(l.level)} ${l.group==='Stories'?'Story':'Dialogue'}</small></div>
 <h1 lang="fr">${esc(l.title)} ${flag}</h1>
 <div class="row" id="meta"><button id="listen">▷ Listen</button><button class="bare" id="back">← All ${l.group.toLowerCase()}</button></div>
 <div class="controls"><span>Speed</span><div id="mode"></div><button class="switch" id="hide">Hide</button><button class="switch" id="space">Space</button><button class="switch" id="both">Translate</button></div>
 <div id="lines"></div><div id="end" class="row"></div><div id="extras" class="row"><small id="position"></small><select id="speed" aria-label="Playback rate">${[.65,.8,1,1.2].map(x=>'<option value="'+x+'">'+x+'×</option>').join('')}</select><button id="mark">Bookmark</button><button data-tab="cards">Flashcards</button></div></div>`
 stage('reading')
 main.querySelector('.flag').append(picture('flag.png'))
 $('#brand').prepend(picture('logo.png'));$('#brand').onclick=$('#back').onclick=()=>{section=l.group;level='';change('books')}
 $('#extras [data-tab]').onclick=()=>change('cards')
 const meta=$('#meta')
 meta.append(wordSwitch())
 if(local)meta.append(button('⤓ Download',async e=>{const b=e.currentTarget;b.disabled=true;try{await pin(l);b.textContent='✓ Saved on device'}catch{b.disabled=false;notify('Could not cache all matched files. Check storage or connection.')}}))
 if(l.images.length||l.videos.length){
  let panel=el('details');panel.append(el('summary','','Illustrations & media'));$('#extras').after(panel)
  panel.ontoggle=async()=>{if(!panel.open||panel.children.length>1)return
   for(const file of l.images){const im=el('img','thumb');im.alt='Lesson illustration';panel.append(im);try{im.src=await asset(file)}catch{im.alt='Image unavailable'}}
   for(const u of l.videos)if(/^https:\/\//.test(u)){let a=el('a','','Open original video ↗');a.href=u;a.target='_blank';a.rel='noreferrer';panel.append(a)}
  }
 }
 $('#speed').value=rate;$('#speed').onchange=e=>{rate=+e.target.value;if(player)player.playbackRate=rate}
 for(const k of ['slow','normal']){
  const b=button(k==='slow'?'Slow':'Normal',()=>{stop();mode=k;labels()});b.dataset.mode=k;$('#mode').append(b)
 }
 for(const k of ['hide','space']){
  const b=$('#'+k);b.setAttribute('aria-pressed','false');b.onclick=()=>b.setAttribute('aria-pressed',$('#lines').classList.toggle(k))
 }
 $('#both').setAttribute('aria-pressed','false')
 $('#both').onclick=()=>{show=!show;$('#both').setAttribute('aria-pressed',show);document.querySelectorAll('.en').forEach(e=>e.hidden=!show)}
 function focus(n,scroll=true){i=n;store('at:'+l.id,i);$('.line.active')?.classList.remove('active');let block=$('#line'+i);block.classList.add('active');if(scroll)block.scrollIntoView({block:'center',behavior:'smooth'})
  $('#position').textContent='Sentence '+(i+1)+' of '+l.lines.length
  $('#mark').textContent=get('mark:'+l.id)===i?'★ Saved':'Bookmark'}
 $('#mark').onclick=()=>{store('mark:'+l.id,get('mark:'+l.id)===i?null:i);focus(i,false)}
 function next(){if(!continuous)return;if(i+1===l.lines.length){stop();notify('End of lesson');return}focus(i+1);play(l.lines[i],next)}
 $('#listen').onclick=()=>{if(continuous)return stop();continuous=true;$('#listen').textContent='■ Stop';focus(i);play(l.lines[i],next)}
 function labels(){
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode))
  l.lines.forEach((x,n)=>{let variants=Object.keys(x.audio),b=$('#sound'+n)
   b.title=variants.length?'Listen to the sentence · '+(x.audio[mode]?mode:variants[0]):'Device voice · original missing';b.setAttribute('aria-label',b.title)
   b.innerHTML=variants.length?'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8M19 5q7 7 0 14"/></svg>':'♪'
  })
 }
 let para
 l.lines.forEach((x,n)=>{
  if(!n||l.lines[n-1].paragraph!==x.paragraph){para=el('p','paragraph');$('#lines').append(para)}
  const block=el('span','line');block.id='line'+n
  if(x.speaker)block.append(el('small','',x.speaker))
  let fr=el('span','fr');fr.lang='fr';let wi=0
  for(const s of x.fr.split(/([\p{L}\p{M}]+(?:[’'-][\p{L}\p{M}]+)*)/u)){
   if(!/\p{L}/u.test(s)){fr.append(s);continue}
   const w=button(s,()=>{stop();focus(n,false);vocab(s,x)},'word')
   const [lv,mark]=x.marks?.[wi++]||[]
   w.dataset.lv=get('word:'+s.toLowerCase().replaceAll('’',"'"))?.label||['','New','Familiar','Learned','Known'][+lv]||''
   if(mark)w.classList.add('grammar')
   fr.append(w)
  }
  const en=el('span','en',x.en||'Translation missing');en.hidden=true
  const bar=el('span','inlineTools'),sound=button('',()=>{stop();focus(n,false);play(x,null,!Object.keys(x.audio).length)});sound.id='sound'+n
  bar.append(sound,button('EN',()=>{en.hidden=!en.hidden;focus(n,false)}),button('+',()=>addCard(x.fr,x.en,x.audio,x.cues),'practice'))
  bar.lastChild.title='Add to practice';bar.lastChild.setAttribute('aria-label','Add to practice')
  block.append(fr,bar,en);para.append(block,' ')
 })
 typeset(book,'Reading',main);labels();focus(i,i>0)
 $('#end').append(button('Back to start',()=>{stop();focus(0)}),button(get('done:'+l.id)?'Reopen lesson':'Mark finished',()=>{store('done:'+l.id,!get('done:'+l.id));change('books')},'primary'))
}
let activeDeck='',rankRange='all'
const cardPair=c=>c.fr+'|'+c.en
const reviewKey=(d,c)=>'review:'+((d.id==='personal'||d.id==='unassigned')?cardPair(c):d.id+':'+c.id)
function review(d,c){return get(reviewKey(d,c),get('review:'+cardPair(c),null))}
function today(){const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
function cardDecks(){
 const source=(book.decks||[]).filter(d=>d&&Array.isArray(d.cards))
 const known=new Set(source.flatMap(d=>d.cards.map(cardPair)))
 const unique=xs=>Array.from(new Map(xs.map(c=>[cardPair(c),c])).values())
 return [...source, {id:'personal',title:'My sentences',cards:unique(personal())},
 {id:'unassigned',title:'Unassigned imports',cards:unique((book.cards||[]).filter(c=>!known.has(cardPair(c))))}]
}
function deckCounts(d){
 const seen=d.cards.map(c=>review(d,c))
 return {new:seen.filter(x=>!x).length,learning:seen.filter(x=>x&&x.stage<2).length,
 due:seen.filter(x=>x&&x.stage>=2&&x.due<=Date.now()).length}
}
// The authorised source's card frames are loaded from the private catalogue.
function flashArt(){
 const assets={'frame-dark':'frame-chalk-fill.png','frame-light':'frame-chalk-cream-fill.png','chip-dark':'frame-chip-fill.png','chip-light':'frame-chip-cream-fill.png','speaker':'icon-say.png','arrow':'arrow-down.png'}
 for(const [key,name] of Object.entries(assets)){
  const path=book.art?.[name]
  if(path)asset(path).then(src=>{if(document.body.dataset.page==='cards'){main.style.setProperty('--fc-'+key,'url("'+src+'")');main.classList.add('has-fc-'+key)}}).catch(()=>{})
 }
}
const cardRecording=c=>typeof c.audio==='string'?!!c.audio:!!Object.keys(c.audio||{}).length
function flashSpeak(items){
 stop()
 // Play all forms in sequence, as on the original card. Examples never autoplay.
 const usable=items.filter(c=>cardRecording(c)||!/[’']$/.test(c.fr))
 const next=i=>{if(i<usable.length)play(usable[i],()=>next(i+1),!cardRecording(usable[i]))}
 next(0)
}
function flashDuration(minutes){return minutes>=1440?minutes/1440+' day'+(minutes===1440?'':'s'):minutes+' min'}
function cards(){
 const decks=cardDecks(),active=decks.find(d=>d.id===activeDeck)
 main.innerHTML='<div class="row study-head"><h2>Flashcard library</h2><button id="new">+ My sentence</button></div><div class="flash-settings"></div><div class="deck-list"></div><section class="study-workspace" hidden></section>'
 stage('cards');flashArt()
 const settings=$('.flash-settings'),list=$('.deck-list'),box=$('.study-workspace')
 const limit=get('flash-limit',20),day=today()
 settings.append(el('span','','New cards per day'))
 for(const n of [0,5,10,20,50]){const b=button(String(n),()=>{store('flash-limit',n);cards()});b.setAttribute('aria-pressed',n===limit);settings.append(b)}
 const info=el('p','flash-note','')
 settings.after(info);info.hidden=true
 const top=book.deckCoverage?.top1000
 if(!top?.identified){const warning=el('p','flash-note','The 1,000-word deck has not yet been identified in the saved catalogue. Run Sync course to capture deck membership. Unassigned cards are not counted as verified vocabulary.');info.after(warning)}
 $('#new').onclick=()=>{const d=dialog('<h2>Add your own sentence</h2><textarea id="fr" placeholder="French"></textarea><textarea id="en" placeholder="English"></textarea>');d.append(button('Save sentence',()=>{let f=$('#fr').value.trim(),e=$('#en').value.trim();if(!f||!e)return;addCard(f,e);$('#pop').close();activeDeck='personal';cards()},'primary'))}
 for(const d of decks){
  const counts=deckCounts(d),row=el('article','deck-tile')
  const title=el('h3','',d.title)
  const meta=el('p','deck-count',d.expected==null?d.cards.length+' cards':d.cards.length+' / '+d.expected+' cards captured')
  const stats=el('div','deck-stats')
  for(const [name,n] of [['New',counts.new],['Learning',counts.learning],['Due',counts.due]]){const t=el('span');t.append(el('strong','',String(n)),el('small','',name));stats.append(t)}
  const action=button(active===d?'Studying':'Study now',()=>{stop();activeDeck=d.id;rankRange='all';cards();$('.study-workspace').scrollIntoView({block:'start',behavior:'smooth'})},'primary')
  action.disabled=!d.cards.length||active===d
  row.append(title,meta,stats,action);list.append(row)
 }
 if(!active)return
 box.hidden=false
 const title=el('div','row')
 title.append(el('h3','',active.title),button('Close',()=>{stop();activeDeck='';cards()},'fc-btn'));box.append(title)
 if(active.cards.some(c=>Number.isInteger(c.rank))){
  const ranges=el('div','flash-settings')
  for(const [label,v] of [['All ranks','all'],['1–100','100'],['101–500','500'],['501–1000','1000']]){
   const b=button(label,()=>{stop();rankRange=v;cards()});b.setAttribute('aria-pressed',rankRange===v);ranges.append(b)
  }box.append(ranges)
 }
 const range=c=>rankRange==='all'||(Number.isInteger(c.rank)&&c.rank<=Number(rankRange)&&c.rank>(rankRange==='100'?0:rankRange==='500'?100:500))
 const pool=active.cards.filter(range)
 const started=decks.flatMap(d=>d.cards.map(c=>review(d,c))).filter(x=>x?.introduced===day).length
 const due=pool.filter(c=>{const r=review(active,c);return r&&r.due<=Date.now()})
 const fresh=started<limit?pool.filter(c=>!review(active,c)):[]
 const c=due[0]||fresh[0]
 if(!c){box.append(el('h3','','All caught up'),el('p','','No cards due in this selection, or your daily new-card limit has been reached.'));return}
 const key=reviewKey(active,c),prior=review(active,c)
 // Preload the saved word recordings while the learner sees the front.
 for(const f of c.forms?.length?c.forms:[c])if(typeof f.audio==='string'&&f.audio)asset(f.audio).catch(()=>{})
 const counts=deckCounts(active),countBar=el('p','flash-session-counts')
 for(const [i,n] of [counts.new,counts.learning,counts.due].entries()){if(i)countBar.append(el('span','',' + '));countBar.append(el('span','flash-number-'+i,String(n)))}
 title.replaceChildren(countBar,button('Close',()=>{stop();activeDeck='';cards()},'fc-btn'))
 const context=el('div','flash-context'),side=el('span','','Front')
 context.append(side)
 if(Number.isInteger(c.rank)){const band=c.rank<=100?100:c.rank<=500?500:1000;context.append(el('span','','Top '+band+' · n° '+c.rank))}
 box.append(context)
 const face=el('div','flash-face'),front=el('div','flash-front')
 front.append(el('h2','flash-question',c.en))
 face.append(front);box.append(face)
 const reveal=button('Show answer',()=>{
  reveal.remove();front.hidden=true;side.textContent='Back'
  const answer=el('div','flash-answer')
  if(c.register)context.append(el('span','flash-register',c.register))
  const forms=c.forms?.length?c.forms:[c],formRow=el('div','flash-forms')
  for(const form of forms){
   const item=el('span','flash-form')
   if(form.label||c.pos)item.append(el('small','',form.label||c.pos))
   item.append(el('span','flash-word',form.fr.replaceAll("'",'’')))
   formRow.append(item)
  }
  answer.append(formRow)
  const listen=button('▶ Listen',()=>flashSpeak(forms),'fc-btn flash-listen')
  listen.title=forms.every(cardRecording)?'Original saved recordings':'Some forms use the device French voice'
  answer.append(listen)
  if(!forms.every(cardRecording))answer.append(el('small','flash-audio-note','Device voice for unsaved recordings'))
  let spokenMode=false
  const examples=el('div','flash-examples')
  const variants=(c.examples||[]).some(ex=>ex.spokenFr)
  const pron=button('Spoken French Pronunciation',()=>{
   if(!variants){notify('Spoken pronunciation has not been collected for this card yet.');return}
   spokenMode=!spokenMode;pron.setAttribute('aria-pressed',String(spokenMode));renderExamples()
  },'fc-btn flash-pron')
  pron.setAttribute('aria-pressed','false')
  if(c.examples?.length)answer.append(pron)
  answer.append(el('p','flash-en',c.en))
  if(c.pronunciation)answer.append(el('p','flash-note',c.pronunciation))
  if(c.definition)answer.append(el('p','flash-definition',c.definition))
  function renderExamples(){
   examples.replaceChildren()
   for(const ex of c.examples||[]){
    const item=el('div','flash-example'),line=el('p','flash-example-fr')
    const fr=spokenMode&&ex.spokenFr?ex.spokenFr.replaceAll('{’}','’'):ex.fr
    const target=ex.target||'',i=target?fr.toLocaleLowerCase().indexOf(target.toLocaleLowerCase()):-1
    if(i>=0){
     const emphasis=el('span','flash-target',fr.slice(i,i+target.length))
     if(ex.tense){const tag=el('small','flash-tense',ex.tense);tag.append(el('span','flash-arrow','↓'));emphasis.append(tag)}
     line.append(el('span','',fr.slice(0,i)),emphasis,el('span','',fr.slice(i+target.length)))
    }else{if(ex.tense)item.append(el('small','flash-tense-alone',ex.tense));line.append(el('span','',fr))}
    const speaker=button('🔊',()=>flashSpeak([ex]),'flash-speaker')
    speaker.setAttribute('aria-label','Listen to the example');speaker.title=cardRecording(ex)?'Listen to the example recording':'Listen with device voice'
    line.append(speaker);item.append(line,el('p','flash-en',ex.en||''))
    examples.append(item)
   }
  }
  renderExamples();answer.append(examples);face.append(answer)
  const actions=el('div','flash-ratings')
  const stage=prior?.stage||0
  for(const [label,step,minutes] of [['Again',0,1],['Hard',1,6],['Good',Math.min(6,stage+1),stage<2?10:[0,0,1440,4320,10080,20160,43200][Math.min(6,stage+1)]],['Easy',Math.min(6,stage+2),[0,0,1440,4320,10080,20160,43200][Math.min(6,stage+2)]]]){
   const b=button('',()=>{stop();store(key,{stage:step,due:Date.now()+minutes*60000,introduced:prior?.introduced||day});cards();$('.study-workspace').scrollIntoView({block:'start'})},'fc-btn')
   b.append(el('strong','',label),el('small','',flashDuration(minutes)));b.setAttribute('aria-label',label+' '+flashDuration(minutes));actions.append(b)
  }box.append(actions)
  flashSpeak(forms)
 },'fc-btn flash-reveal')
 box.append(reveal)
}
function words(){
 stage('words')
 main.innerHTML='<h1>My words</h1><p>Tap a word in a story to save it with its sentence.</p><div class="grid"></div>'
 for(const [k,x] of Object.entries(state))if(k.startsWith('word:')&&x.v){
  const w=x.v;$('.grid').append(button(w.word+' · '+(w.en||w.label),()=>vocab(w.word,w.context),'tile'))
 }
}
function audit(){
 stage('audit')
 const all=book.lessons.flatMap(l=>l.lines),missing=book.lessons.filter(l=>!l.lines.length||book.gaps.some(g=>g.lesson===l.id))
 main.innerHTML=`<h1>Coverage</h1><section id="cloudStats" aria-live="polite"></section><p>Last collector checkpoint · ${esc(book.refreshed||'No completed scan yet')}</p><div class="meters">${[[available().length+' / '+book.lessons.length,'Readers'],[book.matched+' / '+all.length,'With original audio'],[all.filter(x=>x.en).length+' / '+all.length,'With English'],[book.cards.filter(x=>x.audio).length+' / '+book.cards.length,'Cards with audio']].map(x=>'<div class="meter"><strong>'+x[0]+'</strong>'+x[1]+'</div>').join('')}</div><h2>Needs attention</h2><p>Run Sync course to retry missing material. Device speech does not count as a recording.</p><div class="grid"></div>`
 const f=book.deckCoverage?.top1000
 if(f){const label=el('p','flash-note',f.identified?'Most common 1,000 words: '+f.captured+' / '+f.expected+' cards captured; '+f.audio+' cards with word audio; '+(f.formAudio||0)+' / '+(f.formAudioExpected||0)+' form recordings and '+(f.exampleAudio||0)+' / '+(f.examples||0)+' example recordings matched.':'Most common 1,000 words: deck not identified.');$('#cloudStats').after(label)}
 showReport()
 for(const l of missing){let gap=book.gaps.find(g=>g.lesson===l.id),i=gap?gap.line-1:-1;const b=button(l.title+' · '+(i<0?'Pending':'Sentence '+(i+1)+' · '+[gap.audio?'audio':gap.speeds.join(' / '),gap.translation?'English':''].filter(Boolean).join(', ')),()=>reader(l,i),'tile');b.disabled=i<0;$('.grid').append(b)}
}
async function showReport(){
 const box=$('#cloudStats')
 if(!box||local)return
 try{
  const d=await coverage()
  if(!d?.updated){box.textContent='Waiting for the first Mac checkpoint.';return}
  const ago=Math.max(0,Math.round((Date.now()-Date.parse(d.updated))/60000))
  box.textContent=(ago>2?'Last report':d.active?'Collecting':'Paused or finished')+' · '+new Date(d.updated).toLocaleString()+' · '+d.checked+' of '+d.total+' readers checked · '+d.files+' files on Mac · '+d.recordings+' of '+d.expected+' recordings linked · '+d.gaps+' readers with gaps · '+(d.uploading?'Uploading':'Last published library has '+d.published+' readers')
  for(const [label,n] of Object.entries(d.errors||{}))if(n)box.append(el('p','',label+' · '+n))
 }catch{box.textContent='Live progress unavailable. Showing the latest saved library.'}
}
function locked(){
 stop();unlocked=false;book=null;state={}
 if($('#pop').open)$('#pop').close()
 $('#inside').replaceChildren();$('#art').replaceChildren()
 main.innerHTML='<h1>Private library</h1><p>Use your App Monitor passkey to open FrenchStories.</p><button id="unlock">Unlock with passkey</button> <button id="approval">Request App Monitor approval</button>'
 $('#approval').onclick=async()=>{try{await approve();await start()}catch(e){notify(e.message)}}
 $('#unlock').onclick=()=>$('#sync').click()
 $('#sync').textContent='Use passkey'
}
async function start(){
 try{book=await catalog()
  if(book.art?.Comico&&!Array.from(document.fonts).some(f=>f.family==='Comico')){
   try{const f=new FontFace('Comico','url('+await asset(book.art.Comico)+')');document.fonts.add(await f.load())}catch{}
  }
  unlocked=true;await sync()
  if(!local)revision=book.release||''
  if(!local&&(book.pending||location.hash==='#coverage'))change('audit')
  else if(location.hash==='#flashcards')change('cards');else change('books')}
 catch{if(!local){locked();return}main.innerHTML='<h1>Open your library</h1><p>Choose the account button above to connect or reopen the reader from the collector on your Mac.</p>'}
}
document.body.classList.toggle('dark',localStorage.getItem('fs-night')==='1')
$('#night').onclick=()=>{if(!book)return;localStorage.setItem('fs-night',document.body.classList.toggle('dark')?'1':'0');theme()
 for(const card of document.querySelectorAll('.bookcard'))decorate('frame',card)
 if($('.banner'))decorate('mast',$('.banner'))
}
$('#home').onclick=()=>{section='Stories';level='';filter='All';query='';if(book)change('books')}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>book&&change(b.dataset.tab))
$('#sync').textContent=status();$('#sync').onclick=async()=>{try{stop();await connect();await start()}catch{notify('Could not connect. Your saved work is unchanged.')}}
window.addEventListener('online',sync)
if(!local){
 const lock=$('#lock');lock.hidden=false
 lock.onclick=()=>{localStorage.removeItem('app-monitor.admin-session.v2');location.reload()}
 setInterval(async()=>{
  if(!unlocked||busy||document.hidden)return
  busy=true
  try{
   await verify();await sync()
   const next=await latest()
   if(next&&next!==revision&&!$('.reader')&&!$('#pop').open){
    const was=tab
    book=await catalog();revision=book.release
    change(was)
   }else await showReport()
  }catch{locked()}finally{busy=false}
 },60000)
 document.addEventListener('visibilitychange',async()=>{
  if(document.hidden||!unlocked)return
  try{await verify()}catch{locked()}
 })
}
if(local&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>notify('Offline shell unavailable'))
start()

