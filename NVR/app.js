import {normalize,summaries,topics,parseDate,matching,explanationSections,reviewInsights,SKILLS,PRACTICE_ITEMS,packPrivateNotes,unpackPrivateNotes} from './model.mjs';
const $=id=>document.getElementById(id);
const API='https://apps-monitor-api.nirav2000-github.workers.dev/app-monitor';
const IS_LOCAL=['localhost','127.0.0.1'].includes(location.hostname);
const KEY='nvr-review-notes-v1', SESSION_STORE='app-monitor.admin-session.v2';
const access=$('accessGate'),review=$('reviewMain'),signin=$('signInBtn'),signout=$('signOutBtn');
const loginMessage=$('loginMessage'),cloudStatus=$('cloudStatus'),saveBtn=$('saveNotes'),appActions=$('appActions');
const auth=IS_LOCAL?null:window.AppsPasskeyAuth?.create({baseUrl:API,approvalScope:'nvr',approvalButton:signin,sessionStoreKey:SESSION_STORE});
let activities=[],assetMap={},selected=null,notes={},noteTimer=null,notesDirty=false,savingNotes=false,sessionReady=false;
let revealed=new Set(),practiceTopic='Nets and Cubes',practiceStep=0,practiceAnswer=null,practiceHint=false,practiceReason='',netPairsVisible=false,demoRotation=0;
const objectUrls=new Map(),pendingAssets=new Map();
if(IS_LOCAL){try{notes=JSON.parse(localStorage.getItem(KEY)||'{}');if(!notes||typeof notes!=='object')notes={};}catch{notes={};}}
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const noteId=(a,q)=>a.id+'::'+q.number;
function revokeAssets(){for(const url of objectUrls.values())URL.revokeObjectURL(url);objectUrls.clear();pendingAssets.clear();}
function resetData(){activities=[];assetMap={};selected=null;notes={};revealed.clear();notesDirty=false;clearTimeout(noteTimer);revokeAssets();for(const id of ['metrics','activity-list','question-list','detail','history','topics','coaching-insights','coaching-queue','coaching-observations','practice-lessons','practice-question'])$(id).replaceChildren();}
function setLocked(message='Sign in with the Apps passkey to load private assessment records.'){
  sessionReady=false;resetData();access.hidden=false;review.hidden=true;signin.disabled=false;
  loginMessage.textContent=message;cloudStatus.textContent='';signout.hidden=true;saveBtn.hidden=true;appActions.hidden=true;
}
function setUnlocked(){access.hidden=true;review.hidden=false;appActions.hidden=false;signout.hidden=IS_LOCAL;saveBtn.hidden=IS_LOCAL;sessionReady=true;}
function headers(){return auth?.authHeaders()||{};}
async function privateFetch(route,opts={}){
  const response=await fetch(API+'/nvr/'+route,{
    ...opts,headers:{...headers(),...(opts.headers||{})},cache:'no-store',credentials:'omit'
  });
  if(response.status===401||response.status===403) {
    auth?.clearCached();setLocked('The Apps passkey session has expired. Sign in again.');
    throw new Error('Passkey authentication required.');
  }
  return response;
}
async function saveCloudNotes(){
  if(IS_LOCAL||!sessionReady||savingNotes||!notesDirty)return;
  savingNotes=true;saveBtn.disabled=true;
  try{
    while(notesDirty&&sessionReady){
      notesDirty=false;
      const response=await privateFetch('notes',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({notes:packPrivateNotes(notes)})});
      if(!response.ok)throw Error('Could not save notes (HTTP '+response.status+')');
    }
    cloudStatus.textContent='Private notes saved securely.';
  }catch(error){
    notesDirty=true;
    cloudStatus.textContent='Notes not saved: '+error.message+' Export a backup if needed.';
  }finally{savingNotes=false;saveBtn.disabled=false;}
}
function storeNote(id,value){
  const next={bookmarked:!!value.bookmarked,text:String(value.text||'').slice(0,5000)};
  for(const field of ['reasoning','confidence','barrier','support','outcome','reviewedAt']){
    if(typeof value[field]==='string')next[field]=field==='reasoning'?value[field].slice(0,2000):value[field];
  }
  if(id.startsWith('practice::')&&Number.isSafeInteger(value.attempts)&&Number.isSafeInteger(value.successes)){
    next.attempts=value.attempts;next.successes=value.successes;
  }
  notes[id]=next;
  if(IS_LOCAL){try{localStorage.setItem(KEY,JSON.stringify(notes));}catch{$('message').textContent='Could not save local notes. Export a backup.';}return;}
  notesDirty=true;cloudStatus.textContent='Unsaved review changes…';
  clearTimeout(noteTimer);noteTimer=setTimeout(saveCloudNotes,700);
}
async function fetchPrivateAsset(filename){
  if(objectUrls.has(filename))return objectUrls.get(filename);
  if(pendingAssets.has(filename))return pendingAssets.get(filename);
  const promise=(async()=>{
    const r=await privateFetch('assets/'+encodeURIComponent(filename));
    if(!r.ok)throw Error('Image HTTP '+r.status);
    const blob=await r.blob();
    if(!/^image\/(svg\+xml|png|jpeg|gif|webp)$/.test(blob.type))throw Error('Image type unsupported');
    const url=URL.createObjectURL(blob);objectUrls.set(filename,url);return url;
  })();
  pendingAssets.set(filename,promise);
  try{return await promise;}finally{pendingAssets.delete(filename);}
}
async function loadPrivateActivities(){
  const response=await privateFetch('activities');
  if(!response.ok){
    const data=await response.json().catch(()=>({}));
    throw Error(data.error||(response.status===404?'The private NVR data service is not active yet. The public interface is available, but secure data loading is temporarily unavailable.':'Private dataset is unavailable (HTTP '+response.status+').'));
  }
  const data=await response.json();
  if(!data.ok||!Array.isArray(data.activities))throw Error('The private dataset response was invalid.');
  activities=normalize(data.activities);assetMap=data.assets||{};selected=null;
  render();
  cloudStatus.textContent='Assessments loaded securely from '+(data.source==='private-Biz'?'private Biz':data.source==='private-cache'?'protected cloud storage':'a saved private cache')+'.';
}
async function loadCloudNotes(){
  const response=await privateFetch('notes');
  if(response.status===404){notes={};return;} // Older App Monitor Worker lacks this new route.
  if(!response.ok)throw Error('Could not load private notes.');
  const data=await response.json();
  if(!data.ok||!data.notes||typeof data.notes!=='object')throw Error('Invalid private notes response.');
  notes=unpackPrivateNotes(data.notes);
}
async function unlockAndLoad(){
  setUnlocked();$('message').textContent='Loading private assessment records…';
  try{
    await loadCloudNotes();
    await loadPrivateActivities();
  }catch(error){
    if(!sessionReady)return;
    $('message').textContent=error.message+' You can still use Import data to review a local activities.json file in this session.';
    cloudStatus.textContent='Private data connection needs attention.';
  }
}
async function login(){
  if(!auth||!window.PublicKeyCredential){loginMessage.textContent='Passkey authentication is unavailable in this browser.';return;}
  signin.disabled=true;loginMessage.textContent='Approve the Apps passkey on your device…';
  try{
    const result=await auth.passkeyLogin();
    if(result.method&&!['passkey','device'].includes(result.method))throw Error('A verified passkey is required.');
    await unlockAndLoad();
  }catch(error){
    if(!sessionReady)setLocked(error.name==='NotAllowedError'?'Passkey sign-in cancelled.':'Could not sign in: '+error.message);
  }finally{signin.disabled=false;}
}
async function start(){
  if(IS_LOCAL){setUnlocked();signout.hidden=true;saveBtn.hidden=true;
    try{const [r,a]=await Promise.all([fetch('../data/activities.json'),fetch('../data/assets.json')]);
      if(!r.ok)throw Error('Local activities.json is missing');
      activities=normalize(await r.json());assetMap=a.ok?await a.json():{};
      render();
    }catch(error){$('message').textContent=error.message+' Import an activities.json file.';}
    return;
  }
  if(!auth)return setLocked('Apps authentication script could not load. Refresh the page.');
  const existing=auth.restoreSession();
  if(!existing)return setLocked();
  try{
    const verified=await auth.validateSession();
    if(['passkey','device'].includes(verified?.method))return unlockAndLoad();
    return setLocked('Please sign in using a passkey rather than a recovery session.');
  }catch{return setLocked('Previous passkey session could not be verified. Sign in again.');}
}
signin.addEventListener('click',login);
signout.addEventListener('click',async()=>{
  if(notesDirty)await saveCloudNotes();
  try{await auth?.logout();}catch{auth?.clearCached();}
  setLocked('Signed out. Private assessment information has been cleared from the page.');
});
saveBtn.addEventListener('click',async()=>{clearTimeout(noteTimer);notesDirty=true;await saveCloudNotes();});
window.addEventListener('storage',event=>{if(event.key===SESSION_STORE&&!event.newValue&&!IS_LOCAL)setLocked('Signed out in another tab.');});
window.addEventListener('pagehide',revokeAssets);
function show(view){document.querySelectorAll('.view').forEach(e=>e.hidden=e.id!==view);document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));if(view==='coach')renderCoach();if(view==='practice')renderPractice();}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.view)));
function score(a){return a.score_total?`${a.score_correct}/${a.score_total} · ${Math.round(a.score_correct/a.score_total*100)}%`:'Score unavailable';}
function metrics(){const s=summaries(activities);$('metrics').replaceChildren(...[[s.activities,'activity records'],[s.questions,'question summaries'],[s.details,'answer / explanation records'],[s.unavailable,'sessions without answers']].map(([n,t])=>{const d=el('div',undefined,'metric');d.append(el('b',n),el('span',t));return d;}));$('message').textContent=`Partial Atom capture: ${s.details} of ${s.questions} listed questions include answer details. Missing content is marked. This is not the complete test history.`;}
function renderActivities(){const search=$('search').value.toLowerCase();$('activity-list').replaceChildren(...activities.filter(a=>`${a.title} ${a.date}`.toLowerCase().includes(search)).map(a=>{const b=el('button',undefined,'activity-card');b.append(el('small',`${a.date} · ${a.type}`),el('h3',a.title),el('span',score(a),'score'),el('p',a.total_time_display||'Time unavailable'),el('span',`${a.questions.filter(q=>q.details_captured).length}/${a.questions.length} question details captured`,'badge'));if(!a.questions.length)b.append(el('p','Atom returned no answers for this session.','warning'));b.addEventListener('click',()=>{$('activity').value=a.id;show('questions');selected=null;renderQuestions();});return b;}));if(!$('activity-list').children.length)$('activity-list').append(el('p','No activities match.'));}
function renderQuestions(){const rows=[];for(const a of activities){if($('activity').value!=='all'&&$('activity').value!==a.id)continue;for(const q of a.questions){const id=noteId(a,q);if(matching(q,$('filter').value,notes[id]))rows.push({a,q,id});}}if(!rows.some(r=>r.id===selected))selected=rows[0]?.id||null;$('question-list').replaceChildren(...rows.map(r=>{const b=el('button');b.setAttribute('aria-pressed',String(r.id===selected));b.append(el('b',`Q${r.q.number} · ${r.q.correct===null?'Unknown':r.q.correct?'Correct':'Incorrect'}`,r.q.correct?'correct':'incorrect'),el('small',`${r.a.date} · ${r.q.time_seconds??'?'}s`),el('small',r.a.title));b.addEventListener('click',()=>{selected=r.id;renderQuestions();});return b;}));const row=rows.find(r=>r.id===selected);if(row)renderDetail(row);else{$('detail').replaceChildren(el('p','No questions match this filter.'));}}
function picture(url,label){
  const source=assetMap[url];
  if(!source||!/^assets\/asset-[0-9]{4}\.(svg|png|jpe?g|webp|gif|bin)$/.test(source))
    return el('p','Diagram not captured.','missing');
  const img=el('img');img.alt=label;img.loading='lazy';
  const unavailable=()=>{if(img.isConnected)img.replaceWith(el('p','Diagram file is unavailable.','missing'));};
  img.addEventListener('error',unavailable,{once:true});
  if(IS_LOCAL)img.src='../data/'+source;
  else fetchPrivateAsset(source.slice(7)).then(loadedUrl=>{if(sessionReady&&img.isConnected)img.src=loadedUrl;}).catch(unavailable);
  return img;
}

function renderExplanation(raw){
  const container=el('div',undefined,'explanation');
  for(const section of explanationSections(raw)){
    const part=el('section',undefined,'explanation-section'+(section.heading.toLowerCase()==='correct'?' final-rule':''));
    if(section.heading)part.append(el('h3',section.heading,'explanation-heading'));
    if(section.text)part.append(el('p',section.text,'explanation-text'));
    container.append(part);
  }
  return container;
}
function reviewSelect(id,label,field,items,value){
  const wrap=el('label',label,'review-field');
  const select=el('select');
  select.append(...items.map(([v,t])=>new Option(t,v)));
  select.value=value||'';
  select.addEventListener('change',()=>{
    storeNote(id,{...notes[id],[field]:select.value,reviewedAt:new Date().toISOString()});
  });
  wrap.append(select);
  return wrap;
}
function renderReflection(id){
  const current=notes[id]||{};
  const panel=el('section',undefined,'coach-question');
  panel.append(el('h3','Explain the pattern first'),el('p','Before revealing Atom’s answer, ask the learner to describe what changed, what stayed the same, and why he chose his answer. Speak aloud or type.','muted'));
  const prompt=el('label','Learner’s own explanation (optional if spoken aloud)','note-label');
  const response=el('textarea');
  response.rows=3;response.maxLength=2000;
  response.placeholder='I noticed that… I checked… I chose this because…';
  response.value=current.reasoning||'';
  response.addEventListener('input',()=>{
    storeNote(id,{...notes[id],reasoning:response.value,reviewedAt:new Date().toISOString()});
  });
  prompt.append(response);panel.append(prompt);
  const grid=el('div',undefined,'review-fields');
  grid.append(
    reviewSelect(id,'Confidence at the time','confidence',[['','Not recorded'],['sure','Sure'],['unsure','Unsure'],['guess','Guessed'],['cannot_recall','Cannot remember']],current.confidence),
    reviewSelect(id,'Which step was tricky? (ask the learner)','barrier',[['','Not recorded'],['rotation','Rotation / direction'],['position','Position / translation'],['shading','Shading / colour'],['counting','Counting / number'],['multiple_rules','Combining two rules'],['spatial_3d','Imagining a 3D turn / fold'],['rushed','Rushed / did not check'],['other','Something else'],['unknown','Not sure']],current.barrier),
    reviewSelect(id,'How much support?','support',[['','Not recorded'],['independent','Independent'],['hint','One hint'],['guided','Guided step by step'],['cannot_explain','Not yet able to explain']],current.support),
    reviewSelect(id,'After discussion','outcome',[['','Not recorded'],['explained','Explained it unaided'],['needed_help','Explained with help'],['not_yet','Not yet secure']],current.outcome)
  );panel.append(grid);
  panel.append(el('p','These are family observations, not an AI diagnosis. Review them together before treating a pattern as a learning need.','fine-print'));
  return panel;
}
function skillCard(topic){
  const skill=SKILLS[topic];if(!skill)return null;
  const card=el('section',undefined,'skill-card');
  card.append(el('h3','A technique to try: '+skill.name),el('p',skill.idea));
  const steps=el('ol');for(const step of skill.steps)steps.append(el('li',step));card.append(steps);
  card.append(el('p','Ask the learner: '+skill.check,'skill-check'));
  const p=el('p','Away from the screen: '+skill.transfer,'muted');card.append(p);
  if(PRACTICE_ITEMS.some(x=>x.topic===topic)){
    const btn=el('button','Practise this technique');btn.addEventListener('click',()=>{
      practiceTopic=topic;practiceStep=0;practiceAnswer=null;practiceHint=false;practiceReason='';
      show('practice');
    });card.append(btn);
  }
  return card;
}
function renderDetail({a,q,id}){
  const box=$('detail');box.replaceChildren();
  box.append(el('span',a.date+' · Question '+q.number+' · '+(q.time_seconds??'?')+'s','badge'),el('h2',q.prompt||q.header||'Question'),el('p',q.topic||'Topic not captured','muted'));
  if(q.questionImage){
    const d=el('div',undefined,'question-image');d.append(picture(q.questionImage,'Question diagram'));box.append(d);
  }
  box.append(renderReflection(id));
  const isRevealed=revealed.has(id);
  const button=el('button',isRevealed?'Answer revealed':'Reveal Atom answer and explanation','reveal-button');
  if(isRevealed){button.disabled=true;}
  else button.addEventListener('click',()=>{revealed.add(id);renderDetail({a,q,id});});
  box.append(button);
  if(q.answers.length){
    const opts=el('div',undefined,'options');
    q.answers.forEach(answer=>{
      const d=el('div',undefined,'option '+(isRevealed&&answer.correct?'right ':'')+(answer.selected?'chosen':''));
      d.append(el('b',answer.letter),el('small',answer.selected?'the learner chose this':''),el('small',isRevealed&&answer.correct?'Atom’s correct answer':'',isRevealed&&answer.correct?'correct':''));
      (answer.images||[]).forEach(u=>d.append(picture(u,'Option '+answer.letter)));
      opts.append(d);
    });box.append(opts);
  }
  if(isRevealed&&q.explanation){
    const d=el('details');
    d.open=true;d.append(el('summary','Atom’s original explanation — cleaned for reading'),renderExplanation(q.explanation));
    const used=new Set([q.questionImage,...q.answers.flatMap(a=>a.images||[])]);
    for(const i of q.images||[]){
      if(i.src&&i.src.includes('/questions/')&&!used.has(i.src)){
        const panel=el('div',undefined,'question-image');panel.append(picture(i.src,'Explanation diagram'));
        d.append(panel);used.add(i.src);
      }
    }box.append(d);
  }
  if(!q.details_captured)box.append(el('p','Some answer details were not captured. This does not mean the question was left unanswered.','missing'));
  if(isRevealed){const technique=skillCard(q.topic);if(technique)box.append(technique);}
  const bookmark=el('button',notes[id]?.bookmarked?'★ Bookmarked':'☆ Bookmark','small-button');
  bookmark.addEventListener('click',()=>{storeNote(id,{...notes[id],bookmarked:!notes[id]?.bookmarked});renderQuestions();});
  box.append(bookmark);
  const label=el('label','Parent’s review notes','note-label');const area=el('textarea');
  area.placeholder='For example: understood rotation but missed the second rule.';
  area.value=notes[id]?.text||'';area.maxLength=5000;
  area.addEventListener('input',()=>storeNote(id,{...notes[id],text:area.value}));
  label.append(area);box.append(label);
}
function renderCoach(){
  const insight=$('coaching-insights'),queue=$('coaching-queue'),observations=$('coaching-observations');
  insight.replaceChildren();queue.replaceChildren();observations.replaceChildren();
  if(!activities.length){insight.append(el('p','Load private assessment data to see evidence-based priorities.'));return;}
  const s=reviewInsights(activities,notes);
  insight.append(el('p','Based on '+(s.correct+s.wrong)+' captured question results; '+s.details+' have full answer details. Topic labels are available for only some questions. These are observed results, not proof of why the learner chose an answer.','muted'));
  const cards=el('div',undefined,'insight-cards');
  for(const [value,label] of [[s.wrong,'Incorrect responses'],[s.slowWrong,'Incorrect taking 60s+'],[s.reviewed,'Family reflections recorded']]){
    const card=el('div',undefined,'insight-card');card.append(el('b',String(value)),el('span',label));cards.append(card);
  }
  insight.append(cards);
  const t=el('div',undefined,'topic-insights');
  for(const stat of s.topicRows){
    const entry=el('div',undefined,'topic-insight');
    entry.append(el('b',stat.topic),el('span',stat.correct+'/'+(stat.correct+stat.wrong)+' correct · '+stat.accuracy+'% · '+stat.count+' with topic labels · '+stat.details+' with explanations'));
    const track=el('div',undefined,'accuracy-track'),bar=el('div',undefined,'accuracy-bar');bar.style.width=stat.accuracy+'%';track.append(bar);entry.append(track);
    if(SKILLS[stat.topic] && stat.count>=8 && stat.accuracy<65){
      const button=el('button','See technique','text-button');
      button.addEventListener('click',()=>{practiceTopic=stat.topic;practiceStep=0;practiceAnswer=null;show('practice');});
      entry.append(button);
    }
    t.append(entry);
  }insight.append(t);
  if(s.priorities.length){
    insight.append(el('p','Suggested teaching focus: '+s.priorities.map(x=>x.topic).join(', ')+'. These are lower-scoring captured topics with at least eight labelled questions; reassess on fresh work.','coach-emphasis'));
  }
  const sequences=s.sequenceProfile;
  const totalMulti=sequences.multi.right+sequences.multi.wrong;
  const totalSingle=sequences.single.right+sequences.single.wrong;
  if(totalMulti>=4&&totalSingle>=4){
    insight.append(el('h3','A specific pattern worth testing: combining sequence rules'),
      el('p','In the captured sequence questions, '+sequences.multi.wrong+'/'+totalMulti+
        ' questions with two or more linking rules were incorrect, compared with '+
        sequences.single.wrong+'/'+totalSingle+' questions with one linking rule.','coach-emphasis'),
      el('p','This groups questions by rules described in Atom’s explanation. It does NOT show which rule the learner missed. These questions may differ in difficulty; use fresh examples and the learner’s verbal explanation to test the hypothesis.','fine-print'));
  }
  queue.append(el('h3','Questions to review together'),el('p','Prioritised by incorrect answers, long responses and available explanation data. Long times can include pauses; these are not judgements about speed.','muted'));
  for(const item of s.queue.slice(0,8)){
    const button=el('button',undefined,'review-queue-item');
    button.append(el('b',item.date+' · '+item.title+' · Q'+item.number),el('span',item.topic+' · '+(item.seconds??'?')+'s'+(item.correct===false?' · Incorrect':'')));
    button.addEventListener('click',()=>{
      $('activity').value=item.activityId;$('filter').value='all';selected=item.id;show('questions');renderQuestions();
    });queue.append(button);
  }
  observations.append(el('h3','What the learner says during review'));
  if(!s.reviewed)observations.append(el('p','No explanations have been recorded yet. Open a question, ask the learner to describe his thinking, and tag any difficulty only after listening.','muted'));
  else {
    observations.append(el('p',String(s.reviewed)+' questions have recorded family observations. These are user-entered, not inferred.','muted'));
    if(s.barriers.length)for(const row of s.barriers)observations.append(el('p',row.name.replaceAll('_',' ')+' · '+row.count));
  }
  observations.append(el('p','A wrong answer could reflect a misunderstanding, guessing, a slip, fatigue or distraction. Compare spoken reasoning with later independent attempts before reaching a conclusion.','fine-print'));
}

function renderNetLab(){
  const wrap=el('section',undefined,'interactive-net-lab');
  wrap.append(el('h4','Explore an original cube net'),el('p','These six squares make one cube. Which faces are opposite when it folds?','muted'));
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 276 210');
  svg.setAttribute('role','img');svg.setAttribute('aria-label','Cube net: Top above Front, Bottom below Front, and Left, Front, Right, Back across the middle');
  const faces=[
    {x:1,y:0,label:'Top',fill:'#e5dcf5'},
    {x:0,y:1,label:'Left',fill:'#fae7c9'},
    {x:1,y:1,label:'Front',fill:'#d5edf4'},
    {x:2,y:1,label:'Right',fill:'#fae7c9'},
    {x:3,y:1,label:'Back',fill:'#d5edf4'},
    {x:1,y:2,label:'Bottom',fill:'#e5dcf5'}
  ];
  for(const face of faces){
    const rect=document.createElementNS(ns,'rect');
    rect.setAttribute('x',String(face.x*65+8));rect.setAttribute('y',String(face.y*65+8));
    rect.setAttribute('width','65');rect.setAttribute('height','65');
    rect.setAttribute('rx','3');rect.setAttribute('fill',face.fill);
    rect.setAttribute('stroke','#263247');rect.setAttribute('stroke-width','2');
    svg.append(rect);
    const label=document.createElementNS(ns,'text');
    label.setAttribute('x',String(face.x*65+40.5));
    label.setAttribute('y',String(face.y*65+44));
    label.setAttribute('font-size','12');label.setAttribute('fill','#1e2b3c');
    label.setAttribute('font-weight','650');label.setAttribute('text-anchor','middle');
    label.textContent=face.label;svg.append(label);
  }
  wrap.append(svg);
  const button=el('button',netPairsVisible?'Hide opposite pairs':'Reveal opposite pairs','small-button');
  button.addEventListener('click',()=>{netPairsVisible=!netPairsVisible;renderPractice();});wrap.append(button);
  if(netPairsVisible)wrap.append(el('p','Opposite pairs: Top ↔ Bottom; Left ↔ Right; Front ↔ Back. Opposite faces never touch along an edge.','skill-check'));
  return wrap;
}
function renderRotationLab(){
  const wrap=el('section',undefined,'interactive-rotation-lab');
  wrap.append(el('h4','Explore a rotating cube'),
    el('p','Turn the cube. Its faces change what you can see, but none of its faces or neighbours disappear.','muted'));
  const stage=el('div',undefined,'rotation-stage');
  const cube=el('div',undefined,'demo-cube');
  const names=['front','back','left','right','top','bottom'];
  for(const name of names)cube.append(el('div',name,'demo-face '+name));
  cube.style.transform='rotateX(-23deg) rotateY('+demoRotation+'deg)';
  stage.append(cube);wrap.append(stage);
  const button=el('button','Turn 90°','small-button');
  button.addEventListener('click',()=>{demoRotation=(demoRotation+90)%360;cube.style.transform='rotateX(-23deg) rotateY('+demoRotation+'deg)';});
  wrap.append(button,el('p','Notice: even when a face is hidden, it is still there. Next, try this rule with joined blocks.','fine-print'));
  return wrap;
}

function renderPractice(){
  const lessons=$('practice-lessons'),quiz=$('practice-question');
  lessons.replaceChildren();quiz.replaceChildren();
  const topics=[...new Set(PRACTICE_ITEMS.map(q=>q.topic))];
  for(const topic of topics){
    const skill=SKILLS[topic],qs=PRACTICE_ITEMS.filter(q=>q.topic===topic);
    const attempts=qs.reduce((n,q)=>n+(notes['practice::'+q.id]?.attempts||0),0);
    const correct=qs.reduce((n,q)=>n+(notes['practice::'+q.id]?.successes||0),0);
    const btn=el('button',undefined,'lesson-tile'+(practiceTopic===topic?' selected-lesson':''));
    btn.append(el('b',skill.name),el('small',skill.idea),el('small',attempts?correct+'/'+attempts+' correct on attempts':'Not practised yet'));
    btn.addEventListener('click',()=>{practiceTopic=topic;practiceStep=0;practiceAnswer=null;practiceHint=false;practiceReason='';renderPractice();});
    lessons.append(btn);
  }
  const skill=SKILLS[practiceTopic],qs=PRACTICE_ITEMS.filter(q=>q.topic===practiceTopic);
  if(!qs.length)return;
  const question=qs[practiceStep%qs.length];
  const panel=el('section',undefined,'skill-card');
  panel.append(el('p','Step '+(practiceStep%qs.length+1)+' of '+qs.length+' · Original practice question','eyebrow'),
    el('h3',skill.name),el('p',skill.idea));
  const ol=el('ol');for(const step of skill.steps)ol.append(el('li',step));panel.append(ol);
  if(practiceTopic==='Nets and Cubes')panel.append(renderNetLab());
  if(practiceTopic==='Rotating 3D Shapes')panel.append(renderRotationLab());
  panel.append(el('p','Question: '+question.prompt,'practice-prompt'));
  const explain=el('label','Explain your choice aloud or write a sentence (optional)','note-label');
  const textArea=el('textarea');textArea.rows=2;textArea.maxLength=5000;
  textArea.placeholder='My rule is…';
  textArea.value=practiceReason;
  textArea.disabled=practiceAnswer!==null;
  textArea.addEventListener('input',()=>{practiceReason=textArea.value;});
  explain.append(textArea);panel.append(explain);
  const answers=el('div',undefined,'practice-options');
  question.options.forEach((option,i)=>{
    const btn=el('button',option,'practice-option'+(practiceAnswer===i?(i===question.answer?' option-correct':' option-wrong'):''));
    btn.disabled=practiceAnswer!==null;
    btn.addEventListener('click',()=>{
      if(practiceAnswer!==null)return;
      practiceAnswer=i;
      const key='practice::'+question.id;const old=notes[key]||{};
      storeNote(key,{...old,bookmarked:false,text:practiceReason,
        attempts:(old.attempts||0)+1,successes:(old.successes||0)+(i===question.answer?1:0)});
      renderPractice();
    });answers.append(btn);
  });panel.append(answers);
  if(practiceAnswer===null){
    const hint=el('button',practiceHint?'Hint shown':'Show a hint','small-button');
    hint.addEventListener('click',()=>{practiceHint=true;renderPractice();});panel.append(hint);
    if(practiceHint)panel.append(el('p',question.hint,'hint'));
  }else{
    panel.append(el('p',practiceAnswer===question.answer?'Correct. Now explain WHY it works.':'Not yet. Check the rule and have another go on a similar example.','practice-result'));
    if(practiceAnswer!==question.answer)panel.append(el('p','Correct choice: '+question.options[question.answer],'coach-emphasis'));
    panel.append(el('p',question.why));
    panel.append(el('p','Transfer away from the screen: '+skill.transfer,'muted'));
    const next=el('button',practiceStep%qs.length===qs.length-1?'Repeat this skill':'Next question','reveal-button');
    next.addEventListener('click',()=>{practiceStep++;practiceAnswer=null;practiceHint=false;practiceReason='';renderPractice();});panel.append(next);
  }
  quiz.append(panel);
}

function table(headers,rows){const wrap=el('div',undefined,'table-wrap'),t=el('table'),head=el('thead'),tr=el('tr');headers.forEach(h=>tr.append(el('th',h)));head.append(tr);t.append(head);const body=el('tbody');rows.forEach(row=>{const tr=el('tr');row.forEach(v=>tr.append(el('td',v)));body.append(tr);});t.append(body);wrap.append(t);return wrap;}
function progress(){$('history').replaceChildren(table(['Date','Activity','Accuracy','Total time'],[...activities].sort((a,b)=>parseDate(a.date).localeCompare(parseDate(b.date))).map(a=>[a.date,a.title,score(a),a.total_time_display||'Unavailable'])));$('topics').replaceChildren(table(['Topic','Captured questions','Correct','Median time'],topics(activities).map(t=>[t.topic,t.count,`${t.correct}/${t.count}`,t.median===null?'Unavailable':`${t.median}s`])));$('topics').append(el('p','Topic statistics use only questions with captured topic labels; coverage is incomplete.','muted'));}
function render(){metrics();$('activity').replaceChildren(new Option('All activities','all'),...activities.map(a=>new Option(`${a.date} · ${a.title}`,a.id)));renderActivities();renderQuestions();progress();renderCoach();renderPractice();}
$('search').addEventListener('input',renderActivities);$('activity').addEventListener('change',()=>{selected=null;renderQuestions();});$('filter').addEventListener('change',renderQuestions);
$('import').addEventListener('change',async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>30*1024*1024)throw new Error('Import file is too large.');const data=JSON.parse(await f.text());const next=normalize(data);activities=next;assetMap={};selected=null;render();$('message').textContent+=' Imported data is held for this session; it is not uploaded.';}catch(error){$('message').textContent=`Import failed: ${error.message}`;}finally{e.target.value='';}});
$('export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({version:1,notes},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download='nvr-review-notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
await start();
