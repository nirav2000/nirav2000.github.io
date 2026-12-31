/* SightRead Studio v3.0.0 — deterministic, dependency-free music & assessment engine.
   All passages are new, rule-generated educational exercises. */
export const VERSION='3.0.3';
export const DAY=86400000;
export const LETTERS=['C','D','E','F','G','A','B'];
const PCS=[0,2,4,5,7,9,11];
export const KEYS=[['C',0],['G',1],['D',2],['A',3],['E',4],['B',5],['F♯',6],['C♯',7],['F',-1],['B♭',-2],['E♭',-3],['A♭',-4],['D♭',-5],['G♭',-6],['C♭',-7],['A minor',0],['E minor',1],['D minor',-1],['B minor',2],['F♯ minor',3],['C♯ minor',4],['G♯ minor',5],['D♯ minor',6],['A♯ minor',7],['G minor',-2],['C minor',-3],['F minor',-4],['B♭ minor',-5],['E♭ minor',-6],['A♭ minor',-7]];
export const RHYTHMS=[{id:'quarter',label:'Crotchet',values:[1]},{id:'half',label:'Minim',values:[2]},{id:'whole',label:'Semibreve',values:[4]},{id:'rest',label:'Rests',values:[1,2]},{id:'eighth',label:'Quavers',values:[.5]},{id:'dotted',label:'Dotted rhythms',values:[1.5,.5,3]},{id:'sixteenth',label:'Semiquavers',values:[.25]},{id:'compound',label:'Compound metre',values:[.5,1.5]}];
export const LEVELS=['Landmarks','Adjacent notes','Steps & repeats','Skips','Wider range','Rhythmic independence','Changing positions','Keys & chords','Fluent reading','Advanced practice'];
export const FEATURES=[
 ['interval','Read intervals','Steps, repeats, skips and leaps'],
 ['rhythm','Rhythm','Durations, rests, subdivisions and pulse'],
 ['finger','Fingering','Suggested finger choices, hand shifts and thumb crossing'],
 ['hands','Coordination','Separate hands, alternating and simultaneous playing'],
 ['pattern','Patterns','Scales, triads and arpeggios'],
 ['lookahead','Reading ahead','Keep going while preparing the next group'],
 ['expression','Expression','Articulation, dynamics, phrasing and pulse'],
 ['keys','Keys','Key signatures, sharps and flats']
];
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const pct=(a,b)=>b?Math.round(100*a/b):null;
export const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export function rng(seed){let n=Number(seed)>>>0;return ()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
export const seed=()=>Math.floor(Math.random()*4294967295);
export const diatonic=(letter,oct)=>oct*7+LETTERS.indexOf(letter);
export function spelling(d,key='C'){const oct=Math.floor(d/7), li=((d%7)+7)%7,l=LETTERS[li], k=KEYS.find(x=>x[0]===key)?.[1]||0;const order=k>0?'FCGDAEB':'BEADGCF',acc=order.slice(0,Math.abs(k)).includes(l)?Math.sign(k):0;return {d,letter:l,oct,acc,midi:(oct+1)*12+PCS[li]+acc,name:l+(acc===1?'♯':acc===-1?'♭':'')+oct};}
export function writtenPitch(d,acc=0){const sp=spelling(d,'C');return {...sp,acc,midi:sp.midi+acc,name:sp.letter+(acc===1?'♯':acc===-1?'♭':'')+sp.oct}}
export function noteName(m){return ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][m%12]+(Math.floor(m/12)-1)}
export const noteId=(clef,d)=>'note:'+clef+':'+d;
export const landmarks={treble:[28,32,35],bass:[28,24,21]}; // C4, G4, C5 / C4, F3, C3
export const ranges={treble:[5,56],bass:[5,56]};
export function notesFor(clef){let [a,b]=ranges[clef];return Array.from({length:b-a+1},(_,i)=>a+i)}
export function blankProfile(){return {schema:3,concepts:{},events:[],sessions:[],seen:[],prefs:{tempo:60,level:0,range:5,labels:false,fingering:true},daily:{},observations:[]}}
export function concept(p,k){return p.concepts[k]||{n:0,correct:0,independent:0,quick:0,history:[],first:null,last:null,due:null,streak:0,reviewStage:0,retrieval:{1:0,7:0,30:0},transfer:0}}
export function record(p,e){
 const c=concept(p,e.concept), now=e.at??Date.now(), independent=!!e.correct&&!e.hint, quick=independent&&((e.ms!=null&&e.ms<=2000)||(!e.concept.startsWith('note:')&&e.ms==null)), hist=[...c.history,{correct:!!e.correct,independent,quick,at:now}].slice(-10);
 const age=c.first==null?0:(now-c.first)/DAY, retrieval={...c.retrieval};if(e.phase==='retrieval'&&independent){for(const day of [1,7,30])if(age>=day)retrieval[day]=(retrieval[day]||0)+1;}
 const priorStage=c.reviewStage||0, reviewStage=!independent?0:e.phase==='retrieval'&&now>=(c.due||Infinity)?Math.min(2,priorStage+1):priorStage;
 p.concepts[e.concept]={...c,n:c.n+1,correct:c.correct+Number(!!e.correct),independent:c.independent+Number(independent),quick:c.quick+Number(quick),history:hist,first:c.first??now,last:now,streak:independent?c.streak+1:0,reviewStage,due:(!c.due||!independent||e.phase==='retrieval'&&now>=c.due)?now+[1,7,30][reviewStage]*DAY:c.due,retrieval,transfer:c.transfer+Number(e.phase==='transfer'&&independent&&e.novel)};
 p.events.push({...e,id:e.id||id(),at:now});return p.concepts[e.concept]
}
export function status(c){if(!c.n)return 'new';const h=c.history, indep=h.filter(x=>x.independent).length, quick=h.filter(x=>x.quick).length;return c.n>=6&&h.length>=5&&indep/h.length>=.85&&quick/h.length>=.8?'secure':h.length>=3&&indep/h.length<.6?'weak':'developing'}
export function unlocked(p,clef){
 const all=notesFor(clef), start=landmarks[clef], seen=new Set(start);
 // Expand by one adjacent note around each secure landmark, never skip a gap.
 let changed=true;while(changed){changed=false;for(const d of [...seen])if(status(concept(p,noteId(clef,d)))==='secure')for(const j of [d-1,d+1])if(all.includes(j)&&!seen.has(j)){seen.add(j);changed=true;}}
 return [...seen].sort((a,b)=>a-b)
}
export function priority(p,k,now=Date.now()){const c=concept(p,k);if(!c.n)return 1.5;return (status(c)==='weak'?4:status(c)==='developing'?2.4:.35)+(c.due<=now?2:0)+(1-c.independent/c.n)}
export function pickNote(p,clef='mixed',random=Math.random,exclude=[],purpose='practice',includeAccidentals=true){
 let candidates=(clef==='mixed'?['treble','bass']:[clef]).flatMap(c=>unlocked(p,c).map(d=>({clef:c,d,acc:0,concept:noteId(c,d)})));
 if(includeAccidentals&&(p.prefs?.level||0)>=3){let inflections=candidates.filter(n=>status(concept(p,n.concept))==='secure').flatMap(n=>[-1,1].map(acc=>({...n,acc,concept:n.concept+(acc===1?':sharp':':flat')}))).filter(n=>{const m=writtenPitch(n.d,n.acc).midi;return m>=21&&m<=108});candidates.push(...inflections)}
 let filtered=candidates.filter(n=>!exclude.includes(n.concept));if(filtered.length)candidates=filtered;
 if(purpose==='review'){const due=candidates.filter(n=>concept(p,n.concept).n&&concept(p,n.concept).due<=Date.now());if(due.length)candidates=due;else {const familiar=candidates.filter(n=>concept(p,n.concept).n);if(familiar.length)candidates=familiar}}
 if(purpose==='new'){const fresh=candidates.filter(n=>!concept(p,n.concept).n);if(fresh.length)candidates=fresh}
 const weights=candidates.map(n=>priority(p,n.concept)), total=weights.reduce((a,b)=>a+b,0);let t=random()*total;return candidates.find((_,i)=>(t-=weights[i])<=0)||candidates.at(-1)
}
const choose=(r,a)=>a[Math.floor(r()*a.length)];
const metre=x=>x==='6/8'?{beats:3,num:6,den:8,pulse:1.5}:x==='3/4'?{beats:3,num:3,den:4,pulse:1}:x==='2/4'?{beats:2,num:2,den:4,pulse:1}:{beats:4,num:4,den:4,pulse:1};
export const beatMs=ex=>60000/ex.tempo/(ex.metre.pulse||1);
function barRhythm(r,beats,level,kind,met,focus){
 if(focus==='rest')return Array.from({length:beats},()=>1);
 if(focus){const target={quarter:1,half:2,whole:4,eighth:.5,dotted:1.5,sixteenth:.25,compound:1.5}[focus];if(target&&target<=beats){let out=[target],remain=beats-target;while(remain>.0001){let d=remain>=1?1:remain>=.5?.5:.25;out.push(d);remain-=d;}return out}}
 if(kind==='notes'||level===0)return Array.from({length:beats},()=>1);
 const patterns=met==='6/8'?[[1.5,1.5],[.5,.5,.5,1.5],[1,.5,.5,1],[.5,.5,.5,.5,.5,.5]]:beats===4?[[1,1,1,1],[2,1,1],[1,1,2],[4],[2,2],[1,.5,.5,2],[.5,.5,1,1,1],[1.5,.5,1,1],[3,1],[.25,.25,.25,.25,1,2]]:beats===3?[[1,1,1],[2,1],[1,2],[3],[.5,.5,1,1],[1.5,.5,1],[.25,.25,.25,.25,1,1]]:[[1,1],[2],[.5,.5,1],[1,.5,.5],[1.5,.5],[.25,.25,.25,.25,1]];
 const allowed=patterns.filter(a=>a.every(d=>d>= (level>=8?.25:level>=4?.5:1))&&(level>=6||!a.some(d=>d%1!==0&&d!==.5)));
 return choose(r,allowed.length?allowed:patterns.slice(0,1));
}
export function generate(opts={}){
 const level=clamp(+opts.level||0,0,9), s=opts.seed??seed(),r=rng(s),key=opts.key||'C',time=opts.time||'4/4',m=metre(time),bars=clamp(+opts.bars||4,1,16),kind=opts.kind||'reading',hands=opts.hands||'both',tempo=clamp(+opts.tempo||60,30,180);
 const actualHands=kind==='rhythm'?'right':hands;const range=clamp(+opts.range||Math.min(24,3+level*2),3,52), notes=[],markings=[], root=KEYS.find(x=>x[0]===key)?key.split(' ')[0][0]:'C', tonic=diatonic(root,4);
 const target=opts.target?.d, targetClef=opts.target?.clef, scaleBase=tonic, melodyLow=targetClef==='treble'&&Number.isFinite(target)?target-Math.floor(range/2):scaleBase, bassLow=targetClef==='bass'&&Number.isFinite(target)?target-Math.floor(range/2):scaleBase-7;
 let rhLo=clamp(melodyLow,5,Math.max(5,56-range+1)), lhLo=clamp(bassLow,5,Math.max(5,56-range+1));
 // Wider range permits register shifting without forcing unplayable simultaneous leaps.
 let rhHi=Math.min(56,rhLo+range-1),lhHi=Math.min(56,lhLo+range-1);if(hands==='both'){rhLo=Math.max(28,rhLo);rhHi=Math.max(rhLo,Math.min(56,rhHi));lhHi=Math.min(27,lhHi);lhLo=Math.min(lhHi,lhLo)}let rh=clamp(tonic,rhLo,rhHi),lh=clamp(tonic-7,lhLo,lhHi),prevRh=rh;
 const allowedFor=clef=>opts.pool?.[clef]?.length?opts.pool[clef].filter(x=>x>=5&&x<=56):null;
 const bound=(x,lo,hi,pool)=>{x=clamp(x,lo,hi);let local=pool?.filter(d=>d>=lo&&d<=hi);if(!local?.length&&hands!=='both')local=pool;return local?.length?local.reduce((a,b)=>Math.abs(b-x)<Math.abs(a-x)?b:a):x}
 const add=(clef,d,beat,dur,rest=false,extra={})=>{let sp=spelling(d,key);if(!rest&&sp.midi<21)sp=spelling(d+1,key);if(!rest&&sp.midi>108)sp=spelling(d-1,key);notes.push({id:'n'+notes.length,clef,hand:clef==='treble'?'RH':'LH',...sp,beat,dur,rest,bar:Math.floor(beat/m.beats),...extra})};
 let motif=[0,1,2,1],stepIndex=0;let rhPos=rhLo,lhPos=lhLo;
 for(let b=0;b<bars;b++){
  const start=b*m.beats, last=b===bars-1, rhs=kind==='rhythm'?barRhythm(r,m.beats,Math.max(level,2),kind,time,opts.focusRhythm):barRhythm(r,m.beats,level,kind,time,opts.focusRhythm);
  let beat=start;
  const useR=kind==='rhythm'||hands==='right'||hands==='both'||hands==='alternate'&&b%2===0,useL=kind!=='rhythm'&&(hands==='left'||hands==='both'||hands==='alternate'&&b%2===1);
  if(useR){for(let j=0;j<rhs.length;j++){let dur=rhs[j], rest=opts.focusRhythm==='rest'&&b===0&&j===1||level>=3&&kind!=='notes'&&j>0&&!last&&r()<.105;
    let d=rh;if(kind==='rhythm')d=32;else if(last&&j===rhs.length-1&&!(kind==='interval'&&Number.isFinite(opts.focusInterval)))d=tonic;else if(kind==='pattern')d=tonic+(level>=4?[0,2,4,2,0,1,2,3,4][stepIndex++%9]:motif[stepIndex++%4]);else if(kind==='interval')d+=Number.isFinite(opts.focusInterval)?(d+opts.focusInterval<=rhHi?opts.focusInterval:-opts.focusInterval):choose(r,level<2?[-1,0,1]:level<4?[-2,-1,0,1,2]:[-4,-3,-2,-1,1,2,3,4]);else if(b===1&&j<3)d=tonic+motif[j]+1;else d+=choose(r,level<3?[-1,0,1]:level<6?[-2,-1,0,1,2]:[-3,-2,-1,0,1,2,3]);
    if(targetClef==='treble'&&b===0&&j===Math.min(1,rhs.length-1))d=target;
    d=bound(d,rhLo,rhHi,allowedFor('treble'));const art=level>=6&&j%3===1?'staccato':level>=6&&j===0?'accent':null;let shift=d<rhPos||d>rhPos+4;if(shift)rhPos=d>rhPos+4?d-1:d;let f=clamp(1+d-rhPos,1,5);if(kind==='pattern'&&level>=4&&d>=tonic&&d<=tonic+7)f=[1,2,3,1,2,3,4,5][d-tonic];add('treble',d,beat,dur,rest,{finger:f,art,shift});
    if(!rest&&kind==='pattern'&&level>=7&&j===0&&dur>=1&&d+4<=rhHi){add('treble',d+2,beat,dur,false,{finger:3});add('treble',d+4,beat,dur,false,{finger:5});}
    if(!rest){prevRh=rh;rh=d;}beat+=dur;
   }}else if(hands==='alternate')add('treble',32,start,m.beats,true);
  if(useL){let durations=level<3?[m.beats]:level<6?(m.beats===4?[2,2]:[m.beats]):barRhythm(r,m.beats,Math.max(2,level-2),'reading',time);let pos=start;
   durations.forEach((dur,j)=>{let d=last?tonic-7:(tonic-7+[0,3,4,0][b%4]);if(level>=5&&j%2===1)d+=2;if(targetClef==='bass'&&b===0&&j===0)d=target;d=bound(d,lhLo,lhHi,allowedFor('bass'));let rest=level>=5&&j>0&&r()<.15;let shift=d<lhPos||d>lhPos+4;if(shift)lhPos=d>lhPos+4?d-3:d;add('bass',d,pos,dur,rest,{finger:clamp(5-(d-lhPos),1,5),shift});if(!rest&&level>=7&&j===0&&d+4<=lhHi){add('bass',d+4,pos,dur,false,{finger:1});}lh=d;pos+=dur})
  }else if(hands==='alternate')add('bass',26,start,m.beats,true);
  if(level>=5&&(b===0||b===Math.floor(bars/2)))markings.push({beat:start,text:b===0?'p':'mf'});if(level>=7&&b===bars-1)markings.push({beat:start,text:'dim.'});
 }
 for(let i=notes.length-1;i>=0;i--){let n=notes[i];if(!n.rest&&notes.some((x,j)=>j<i&&!x.rest&&x.midi===n.midi&&x.beat===n.beat))notes.splice(i,1)}
 notes.sort((a,b)=>a.beat-b.beat||a.midi-b.midi);return {seed:s,level,kind,key,time,metre:m,bars,tempo,hands:actualHands,range,notes,markings,focusRhythm:opts.focusRhythm||null,focusInterval:opts.focusInterval??null,totalBeats:bars*m.beats,concepts:[...new Set(notes.filter(n=>!n.rest).map(n=>noteId(n.clef,n.d)))]}
}
export function fingerprint(ex){return [ex.key,ex.time,ex.hands,...ex.notes.map(n=>[n.beat,n.clef,n.rest?'r':n.midi,n.dur].join(':'))].join('|')}
export function groups(ex){let map=new Map();for(const n of ex.notes.filter(n=>!n.rest)){if(!map.has(n.beat))map.set(n.beat,[]);map.get(n.beat).push(n)}return [...map.entries()].map(([beat,notes])=>({beat,notes}))}
export function score(ex,events,{offset=0,ignorePitch=false}={}){
 const beatMs=60000/ex.tempo/(ex.metre.pulse||1),tolerance=Math.max(85,beatMs*.18),window=Math.max(240,beatMs*.80);const ordered=events.map((e,i)=>({...e,order:i})).sort((a,b)=>a.t-b.t||a.order-b.order);const ons=ordered.filter(e=>e.type==='on').map((e,i)=>({...e,i,t:e.t-offset})),offs=ordered.filter(e=>e.type==='off'),used=new Set(),results=[];
 const expected=ex.notes.filter(n=>!n.rest).sort((a,b)=>a.beat-b.beat||a.midi-b.midi);
 const assignment=new Map(),pairs=[];for(const n of expected)for(const e of ons){const delta=Math.abs(e.t-n.beat*beatMs);if((ignorePitch||e.midi===n.midi)&&delta<=window)pairs.push({n,e,delta})}pairs.sort((a,b)=>a.delta-b.delta||a.n.beat-b.n.beat||a.e.i-b.e.i);for(const {n,e} of pairs){if(!assignment.has(n.id)&&!used.has(e.i)){assignment.set(n.id,e);used.add(e.i)}}
 for(const n of expected){const target=n.beat*beatMs;const e=assignment.get(n.id);
  if(!e){results.push({...n,status:'missed',pitch:false,timing:false,delta:null,hold:null,velocity:null});continue}
  used.add(e.i);let delta=e.t-target, raw=e.t+offset,nextOn=ons.find(o=>o.midi===e.midi&&o.t>e.t),off=offs.find(o=>o.midi===e.midi&&(o.t>raw||o.t===raw&&o.order>e.order)&&(!nextOn||o.t<nextOn.t+offset||o.t===nextOn.t+offset&&o.order<nextOn.order)),hold=off?Math.max(0,off.t-raw):null;let ratio=hold===null?null:hold/(n.dur*beatMs);let duration=ratio===null?null:n.art==='staccato'?ratio>=.2&&ratio<=.75:ratio>=.65&&ratio<=1.45;
  results.push({...n,status:Math.abs(delta)<=tolerance?'correct':'late',pitch:true,timing:Math.abs(delta)<=tolerance,delta:Math.round(delta),hold:hold===null?null:Math.round(hold),duration,velocity:e.velocity??null})
 }
 const extras=ons.filter(e=>!used.has(e.i)),correct=results.filter(n=>n.pitch).length,timed=results.filter(n=>n.timing).length,held=results.filter(n=>n.duration!==null&&n.duration!==undefined),hand=clef=>{let a=results.filter(n=>n.clef===clef);return {total:a.length,pitch:pct(a.filter(n=>n.pitch).length,a.length),timing:pct(a.filter(n=>n.timing).length,a.length)}},expectedGroups=groups(ex),gaps=expectedGroups.filter(g=>!results.some(n=>n.beat===g.beat&&n.pitch)).length;
 let hesitations=0;for(let i=1;i<ons.length;i++)if(ons[i].t-ons[i-1].t>2.2*beatMs&&expectedGroups.some(g=>g.beat*beatMs>ons[i-1].t+beatMs*.5&&g.beat*beatMs<ons[i].t-beatMs*.5&&!results.some(n=>n.beat===g.beat&&n.pitch)))hesitations++;
 const playedDynamics=results.filter(n=>n.velocity!=null),dyn=ex.markings.filter(x=>x.text==='p'||x.text==='mf').map((m,i,a)=>({text:m.text,average:mean(playedDynamics.filter(n=>n.beat>=m.beat&&n.beat<(a[i+1]?.beat??Infinity)).map(n=>n.velocity))}));
 return {results,extras,total:expected.length,correct,timed,pitch:pct(correct,expected.length),rhythm:pct(timed,expected.length),duration:pct(held.filter(n=>n.duration).length,held.length),held:held.length,continuity:pct(expectedGroups.length-gaps,expectedGroups.length),missed:expected.length-correct,extra:extras.length,meanError:mean(results.filter(n=>n.delta!==null).map(n=>Math.abs(n.delta))),treble:hand('treble'),bass:hand('bass'),unplayedGroups:gaps,hesitations,dynamics:dyn,pedal:events.filter(e=>e.type==='pedal').length}
}
export const mean=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):null;
export function evidence(p){
 const e=p.events, indep=e.filter(x=>x.correct&&!x.hint), ret=e.filter(x=>x.phase==='retrieval'&&Number.isFinite(x.taughtAt)&&x.at-x.taughtAt>=7*DAY),tr=e.filter(x=>x.phase==='transfer'&&x.novel&&Number.isFinite(x.taughtAt));
 const metric=(a,b)=>({value:pct(a,b),n:b});return {accuracy:metric(e.filter(x=>x.correct).length,e.length),independence:metric(indep.length,e.length),retention:metric(ret.filter(x=>x.correct&&!x.hint).length,ret.length),transfer:metric(tr.filter(x=>x.correct&&!x.hint).length,tr.length)}
}
export function recommendation(p){const recent=p.sessions.filter(s=>s.mode==='assessment'&&s.source!=='demo'&&s.novel).slice(-3);const level=p.prefs.level||0;if(recent.length>=2&&recent.slice(-2).every(s=>s.pitch>=85&&s.rhythm>=80&&s.continuity>=85&&s.level===level&&s.hints===0&&s.extra<=Math.max(1,s.total*.08)))return Math.min(9,level+1);return level}
