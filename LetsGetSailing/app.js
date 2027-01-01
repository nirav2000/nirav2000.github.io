const $=id=>document.getElementById(id), modes=['Baseline','Learn','Assessment'],topics=['Crossing courses','A tight tack','The leeward mark']
const data=[
['A','You’re sailing upwind. Red B is approaching from the other side. Both boats are holding their course.','Who must keep clear?',['Blue A','Red B','The slower boat'],0],
['B','You’re on starboard tack. Blue A is turning across your bow. Watch where her bow points when the animation stops.','Who must keep clear at the freeze?',['B, because A is ahead','A, until she reaches close-hauled','Whichever boat is faster'],1],
['A','Both boats must leave the yellow mark to starboard. Watch the first bow reach the zone and compare that moment with the later overlap.','Who must give mark-room at the freeze?',['A must give B mark-room','Neither boat','B must give A mark-room'],2],
['B','You are on starboard. A is approaching on port and it is now clear she is unable or unwilling to keep clear. You can still avoid contact.','What should you do next?',['Hold course whatever happens','Manoeuvre to avoid contact','Hail “Starboard” and wait'],1],
['A','You complete a tack onto starboard just ahead of B. B is clear astern when your bow reaches close-hauled.','What must you initially give B?',['Room to keep clear','A full two hull lengths','Nothing once clear ahead'],0],
['B','You and A are both reaching towards a starboard-hand mark. Pause and watch which boat first touches the dashed zone and where the other bow is at that instant.','Who must give mark-room?',['B, because B reaches the zone first','Neither until they turn','A, the outside boat'],2],
['A','The boats have swapped sides. You hold your course on blue A. Red B is approaching on a crossing course.','Which call to your helm is accurate?',['“We’re port. Keep clear.”','“We’re starboard. Watch red and avoid contact if needed.”','“We have rights because we’re blue.”'],1],
['B','A has just reached close-hauled clear ahead of you. You react promptly, but A has left you no seamanlike way to keep clear.','Which rule did A break when acquiring right of way?',['13, until her sails fill','12, because she is ahead','15, by leaving too little room'],2],
['B','Both boats must leave the mark to starboard. You’re on the track nearer the mark. Watch the positions at first zone entry.','Which fact decides the initial mark-room entitlement?',['B enters without an overlap, so A owes B mark-room','A later overlaps, so B owes A mark-room','B is closer to the mark at the end'],0]
]
// Each numbered card explains the specific obligation at a plotted moment.
// These original scenarios use the RRS 2025–2028; book chapters are reading references.
const lessons=[
{
 title:'Port gives way to starboard', takeaway:'A needs to make a clear, early manoeuvre. B may hold her course while A is keeping clear, and must avoid contact when necessary.',
 a:['You are on port tack. Looking forward, the wind comes from your left.','Choose a safe route behind B, or tack with enough time and space. Make your intentions obvious through your manoeuvre.'],
 b:['You are on starboard tack. You can continue while A is keeping clear.','Watch A. If it becomes clear that she is failing to keep clear, take avoiding action if reasonably possible.'],
 rules:[['10','Who has right of way?',0,'A is on port and B is on starboard. A must keep far enough away that B can sail her course without taking avoiding action.','See the crossing'],['14(a)','When to act to avoid contact',1,'B has right of way, but must act if it becomes clear A is not keeping clear and contact can reasonably be avoided. A must also avoid contact if reasonably possible.','See the closing distance']],
 tip:'On the boat: identify your tack before judging the other boat. You can call “Starboard” to alert her; the hail does not create your rights.', chapter:7, pages:'pp. 16–17'
},
{
 title:'The tack has a beginning and an end', takeaway:'At the freeze, A is still tacking. A must keep clear of B until her heading reaches close-hauled.',
 a:['Before turning, you are on port tack. Keep clear of B.','Once your bow passes through the wind, keep clear throughout the rest of the tack. You cannot rely on your new starboard tack while you are still subject to Rule 13.'],
 b:['You have right of way while A approaches on port and while she is subject to Rule 13.','If A’s turn creates a risk of contact, act if reasonably possible. Note the moment you needed to move.'],
 rules:[['10','Before A turns',0,'A is on port and B is on starboard. A must keep clear.','Before the tack'],['13','During the tack',1,'A has crossed head to wind, but her bow has not yet reached close-hauled. Rule 13 requires her to keep clear; Rules 10, 11 and 12 are suspended for her during this interval.','See the freeze'],['14(a)','Throughout the encounter',1,'Both boats must avoid contact if reasonably possible. B can wait until it becomes clear A is not keeping clear before taking avoiding action.','See the close approach']],
 tip:'Watch the bow, not the canvas of the sail. Rule 13 ends at a close-hauled heading. The next exercise shows what changes at that moment.',chapter:7,pages:'pp. 16–17'
},
{
 title:'A late overlap does not rewrite the rounding', takeaway:'A entered the zone without an overlap. B must give A mark-room even though B later gets between A and the mark.',
 a:['Notice the positions at the first zone entry. B is clear astern and must give you mark-room.','At the freeze B is overlapped to leeward. Keep clear as required by Rule 11 while taking the mark-room to which you are entitled.'],
 b:['You arrived too late to establish the inside overlap before the first entry. You still owe A mark-room.','Although you are now the leeward right-of-way boat, leave the space A needs for her entitled rounding.'],
 rules:[['18.1(a)','When mark-room begins','zone','Both must leave the mark to starboard. Rule 18 applies once the first hull reaches the zone, and none of its stated exclusions applies here.','First zone entry'],['18.2(a)(2)','No overlap at first entry','zone','A is the first boat in the zone. B is clear astern, so B owes A mark-room. Check the stern lines at this instant.','Look at both sterns'],['18.2(a)','The later overlap',1,'B becomes overlapped on the inside. Her obligation to A continues while Rule 18 applies. A has neither left the zone nor passed head to wind, and the mark-room has not been given.','See the late overlap'],['11','Who keeps clear now?',1,'Both boats are on the same tack and overlapped. A is windward, so she must keep clear of B, even though B owes A mark-room.','See the wind direction'],['43.1(b)','If A is forced to break Rule 11',1,'If A breaks Rule 11 as a consequence of an incident with B while sailing within the mark-room to which A is entitled, she can be exonerated under this rule. This is conditional on the actual facts.','Review the overlap']],
 tip:'Remember the instant of first zone entry, not just who is physically inside at the mark. Rule 18.2(e): if there is reasonable doubt an overlap began or ended in time, presume that it did not.',chapter:11,pages:'pp. 18–19; Rule 43, p. 30'
},
{
 title:'Right of way carries responsibility', takeaway:'You should manoeuvre in time to avoid contact. Taking avoiding action does not excuse A’s earlier failure to keep clear.',
 a:['You are on port. Change course or tack early enough for B to keep her original course safely.','A warning from B is useful, but the obligation to keep clear exists without a hail.'],
 b:['You are on starboard. Watch for A to give way.','Once it is clear that A is not keeping clear, act to avoid contact if reasonably possible. Choose the safest available manoeuvre.'],
 rules:[['10','A must keep clear',0,'Port A must avoid creating a situation where starboard B has to take avoiding action.','Watch the crossing develop'],['14(a)','B must now avoid contact',1,'The situation description tells us it is clear A is not keeping clear. B must take avoiding action if reasonably possible; simply shouting and waiting is insufficient.','Freeze at the decision']],
 tip:'If you believe A broke a rule, you can protest without waiting for contact. Avoid contact first when needed, and remember what you saw.',chapter:7,pages:'pp. 16–17'
},
{
 title:'Finishing a tack changes your rights', takeaway:'A has completed her tack and is clear ahead. B must now keep clear, but A must initially allow B room to respond.',
 a:['On port, then through the tack, keep clear of B.','When you reach close-hauled on starboard, check that B has room to respond promptly in a seamanlike way. The rules do not prescribe a fixed two-hull-length distance.'],
 b:['Before A reaches close-hauled, A must keep clear. Watch the bow.','Once A is close-hauled and clear ahead, you must keep clear. If A has not given you initial room, make the safest available manoeuvre and note the timing.'],
 rules:[['10','Before the turn',0,'A approaches on port while B is on starboard. A keeps clear.','Before A tacks'],['13','A is tacking',.79,'After A passes head to wind, A keeps clear until reaching close-hauled.','While A is turning'],['12','At completion',1,'Both are now on starboard tack without an overlap. A is clear ahead; B must keep clear.','See close-hauled'],['15','Room at the change of right of way',1,'A obtained right of way through her own tack, so she must initially give B room to keep clear. The rule does not specify a particular separation or number of seconds.','See the available space']],
 tip:'When judging a protest, ask when B first had to manoeuvre. Before the tack completed, Rule 13 is relevant. Immediately afterwards, Rule 15 may be relevant.',chapter:7,pages:'pp. 16–17'
},
{
 title:'Inside at the critical moment', takeaway:'B already has an inside overlap when B reaches the zone. A must leave room for B’s rounding.',
 a:['You are on the outside track. Before the rounding, check whether B has an overlap at first zone entry.','Here B has the overlap, so allow space for B to sail to the mark, round it and leave it astern. You are also windward and must keep clear.'],
 b:['You are between A and the mark and already overlapped at first entry.','You are entitled to mark-room and have leeward right of way in this snapshot. If you change course, allow A room to keep clear.'],
 rules:[['18.1(a)','The zone triggers Rule 18','zone','The boats must leave the same mark to starboard. B is the first boat to reach the zone. This triggers the rule between them here.','First zone entry'],['18.2(a)(1)','Overlap at entry','zone','B’s bow is ahead of A’s stern line and A’s bow is ahead of B’s stern line. B is inside; A is outside and must give B mark-room.','Compare both stern lines'],['11','Same-tack right of way',1,'A is windward; B is leeward. A must keep clear. Rule 18 adds the obligation to give mark-room.','See who is leeward'],['16.1','If B changes course to round',1,'If right-of-way boat B changes course, she must give A room to keep clear. The animation stops on approach; this obligation matters during the turn.','See the approach']],
 tip:'Mark-room describes the space B needs for the rounding. It is not itself a right-of-way rule. In this example, the two obligations point in the same direction.',chapter:11,pages:'pp. 16–19; Definitions'
},
{
 title:'Recognise the tack whichever side you see', takeaway:'A is now on starboard. B is on port and must keep clear. A should stay alert and avoid contact when required.',
 a:['Look along your blue bow. The wind comes from the right, so you are on starboard.','Tell the helm what you see and watch for B’s response.'],
 b:['You have the wind on your left and are on port.','Make an early, unambiguous adjustment to keep clear of A.'],
 rules:[['10','Port versus starboard',0,'The wind direction and the headings decide the tacks. Red B is on port and blue A is on starboard. B keeps clear.','Check the tacks'],['14(a)','Safety as they converge',1,'If it becomes clear B is failing to keep clear, A must act to avoid contact if reasonably possible. B also has a duty to avoid contact.','Review the freeze']],
 tip:'Practise recognising port and starboard on different screen orientations and from your own cockpit. Boat colour does not give any rights.',chapter:7,pages:'pp. 16–17'
},
{
 title:'A tack can finish and still leave too little room', takeaway:'A acquired right of way by tacking, but the incident states B had no seamanlike way to keep clear. That is a breach of Rule 15.',
 a:['While turning onto starboard, you must keep clear.','At close-hauled, you become clear ahead. Leave space for B to react promptly and manoeuvre safely.'],
 b:['Watch when A reaches close-hauled. The incident tells you that you had insufficient initial room to keep clear despite responding promptly.','Avoid contact if reasonably possible. If you decide to protest, remember the position when A finished the tack and your avoiding action.'],
 rules:[['13','Prior to close-hauled',.79,'A must keep clear during the tack. Rule 13 ends at close-hauled, even if the sails have not yet filled.','See the turning boat'],['12','At close-hauled',1,'A is clear ahead and now has right of way over B, which is clear astern.','See the completed tack'],['15','The immediate obligation',1,'B was unable to keep clear in a seamanlike way despite a prompt response. Because A gained right of way through her own manoeuvre, A failed to give B initial room.','See the short gap'],['14(a)','Avoid contact',1,'Both boats must avoid contact if reasonably possible. B’s avoiding action does not resolve which boat broke Rule 15.','See the decision point']],
 tip:'The conclusion depends on the supplied fact that B had no seamanlike way to keep clear. The drawing by itself cannot establish that for every wind or boat speed.',chapter:7,pages:'pp. 16–17; Rules 60.2–60.3, pp. 36–37',protest:true
},
{
 title:'Keep the first-entry fact in mind', takeaway:'B reaches the zone clear ahead. A owes B mark-room and a later outside overlap does not reverse that entitlement.',
 a:['At first zone entry you are clear astern of B. You must give B mark-room.','Your later overlap on the outside does not erase that duty. At the freeze you are also windward and must keep clear.'],
 b:['You entered first without an overlap, so A owes you mark-room.','You are also leeward once A overlaps. As you turn, give A room to keep clear when changing course.'],
 rules:[['18.1(a)','First boat in the zone','zone','Both must leave the mark to starboard. Rule 18 begins to apply when B enters.','See first entry'],['18.2(a)(2)','No overlap at entry','zone','A’s bow is behind B’s stern line when B first enters. A must give B mark-room.','Check B’s stern'],['18.2(a)','Late outside overlap',1,'A later overlaps. Her mark-room obligation persists because B has not passed head to wind, left the zone or received her full mark-room.','See the overlap'],['11','Current right of way',1,'A is now windward of B on the same tack, so A must keep clear.','See who is windward'],['16.1','If B turns',1,'When B changes course with right of way, B must give A room to keep clear. This is relevant when B begins the turn, beyond the freeze.','See the approach']],
 tip:'Compare this exercise with the first mark exercise. You should get the same result if you reverse the colours, provided the first-entry facts are reversed too.',chapter:11,pages:'pp. 16–19'
}
]
const tips=['Identify which side the wind comes from for each boat. Watch the approaching bows.','Watch A’s bow as it passes through the wind, then reaches close-hauled.','Pause at first zone entry. Compare each bow with the other boat’s stern line.']
let idx=0,t=0,run=false,rate=1,pick=-1,help=false,last=0,start=0,records={},saved=true,review=false
try{let found=JSON.parse(localStorage.sailingPilot1||'{}');if(found&&typeof found==='object'&&!Array.isArray(found))records=found;idx=data.findIndex((_,i)=>!records[i]);if(idx<0)idx=0}catch{saved=false}
const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+d+'</svg>'
const replay=icon('<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>')
function firstInStage(k){return [0,1,2].map(a=>3*k+a).find(a=>!records[a])??3*k}
function show(i=idx){
 idx=i;review=false;let m=Math.floor(i/3),n=i%3
 $('train').className='on';$('results').className=''
 $('app').innerHTML=`<div class="banner has-photo"><div><span class="eyebrow">The racing rules · 2025–2028</span><h1>Race with confidence.</h1><p>Read the wind, recognise your rights and make the right call.</p></div></div>
 <nav class=stagebar aria-label="Training stages">${modes.map((x,k)=>`<button class="stage ${k===m?'on':''}" onclick="show(${firstInStage(k)})"><span class=stage-icon>${k+1}</span><span><span class=stage-label>${x}</span><span class=stage-detail>${['Test your instincts','Understand each call','Apply what you learnt'][k]}</span></span><span class=stage-count>${[0,1,2].filter(j=>records[k*3+j]).length}/3</span></button>`).join('')}</nav>
 <div class="row scenario-head"><div><small>${modes[m]} / scenario ${n+1} of 3</small><h1>${topics[n]}</h1></div><div class=scenario-dots aria-label="Scenarios">${[0,1,2].map(j=>`<button title="${topics[j]}" aria-label="${topics[j]}" class="${j===n?'on ':''}${records[m*3+j]?'done':''}" onclick="show(${m*3+j})">${j+1}</button>`).join('')}</div></div>
 <section class=lesson><article class="card simulator" id=simulator><div class=sim-top><span>Overhead view · wind shown by arrow</span><div class=legend><span class=boat-pill><span class=dot>A</span> Blue</span><span class=boat-pill><span class="dot red">B</span> Red</span></div></div><canvas id=sea width=1440 height=${n===2?1040:860} style="aspect-ratio:720/${n===2?520:430}" aria-label="Two dinghies viewed from above. Wind flows down the screen."></canvas>
 <div class=controls><button id=play onclick="toggle()"></button><button aria-label="Replay" onclick="seek(0);toggle()">${replay}</button><input type=range aria-label="Scrub through incident" min=0 max=1000 value=0 oninput="seek(this.value/1000)" id=track><span id=clock></span><select aria-label="Playback speed" onchange="rate=+this.value">${[.25,.5,1,1.5].map(r=>`<option value="${r}" ${rate==r?'selected':''}>${r}×</option>`).join('')}</select></div>
 <div class=chart-caption><span>Watch, pause or drag the timeline.</span><span id=frame-caption>Animation</span></div></article>
 <aside class="card question" id=question></aside></section>
 <div id=debrief-slot></div>
 <div class=footer><span>Pilot v0.2.0 · RRS 2025–2028 · Browser-local progress</span><button onclick="report()">All scenarios &amp; scores</button></div>`
 pick=records[i]?.pick??-1;help=m===1||!!records[i];start=0;panel();seek(0);toggle();window.scrollTo(0,0)
}
function next(){if(idx===8)report();else show(idx+1)}
function nextText(){return idx===8?'See my results':idx%3===2?'Go to '+modes[Math.floor(idx/3)+1]:'Next scenario'}
function panel(){
 let [boat,info,q,choices,correct]=data[idx],r=records[idx],n=idx%3,m=Math.floor(idx/3)
 $('question').innerHTML=`<div class=identity><span class="dot ${boat=='B'?'red':''}">${boat}</span><div><small>Your boat</small><div><strong>${boat==='A'?'Blue A':'Red B'}</strong></div></div></div><p class=intro>${info}</p>
 ${m===1&&!r?`<div class=tip><strong>Watch for this</strong><br>${tips[n]}</div>`:''}<h2>${q}</h2>
 ${choices.map((x,j)=>`<button class="choice ${r?j===correct?'good':j===pick?'bad':'':j===pick?'chosen':''}" ${r?'disabled':''} aria-pressed="${j===pick}" onclick="pick=${j};panel()"><b>${r&&j===correct?'✓':r&&j===pick?'×':'ABC'[j]}</b>${x}</button>`).join('')}
 ${r?`<div class="result-label ${r.ok?'':'wrong'}">${r.ok?'✓ Correct call':'Review this call'}</div><div class=result-summary>${lessons[idx].title}.</div><button class=primary onclick="openDebrief()">Read the explanation ↓</button><button class=secondary onclick="next()">${nextText()} →</button>`:`<button class=primary id=check onclick="check()" ${pick<0||!start?'disabled':''}>${start?'Check my call':'Watch to the freeze…'}</button>`}`
 if(r)renderDebrief()
 else $('debrief-slot').replaceChildren()
}
function openDebrief(){$('debrief').scrollIntoView({behavior:'smooth',block:'start'})}
function jumpMoment(mark){
 seek(mark==='zone'?momentAt():Number(mark));help=true;draw();$('simulator').scrollIntoView({behavior:'smooth',block:'start'})
}
function renderDebrief(){
 const l=lessons[idx],boat=data[idx][0]
 $('debrief-slot').innerHTML=`<article class="card debrief" id=debrief aria-label="Scenario explanation"><div class=debrief-head><div><small>Race debrief</small><h2>${l.title}</h2><p class=keyline>${l.takeaway}</p></div></div>
 <div class=debrief-grid><section><h3>The rules in this incident</h3><div class=rulelist>${l.rules.map(([num,title,mark,explain,link])=>`<div class=rulecard><div class=rulecard-heading><span class=rule-num>Rule ${num}</span><strong>${title}</strong></div><p>${explain}</p><button class=moment-button onclick="jumpMoment('${mark}')">↶ ${link}</button></div>`).join('')}</div></section>
 <section><h3>What each helm should do</h3><div class=perspective>${['A','B'].map(b=>`<div class="perspective-card ${b==='B'?'b':''}"><h4><span class="dot ${b==='B'?'red':''}">${b}</span> ${b===boat?'Your perspective':'Other boat'} · ${b==='A'?'Blue':'Red'}</h4><ul>${l[b.toLowerCase()].map(z=>`<li>${z}</li>`).join('')}</ul></div>`).join('')}</div>
 <div class=tactical><strong>Remember on the water</strong><p>${l.tip}</p></div>
 ${l.protest?`<div class=protest><h3>Practise your protest hail</h3><p>A is within hailing distance. Nobody is in danger, there is no injury or serious damage, and you intend to protest. Say the required hail aloud.</p><details><summary>Check your hail</summary><p><b>Rule 60.2(a)(1)</b> · Hail “Protest!” at the first reasonable opportunity. Under the standard rules, your GP14 does not need to display a red flag (hull length under 6 m).</p><p><b>Rule 60.3</b> · Deliver a written protest identifying the boats and incident within the applicable time limit. Check the sailing instructions. Record the moment A completed the tack and the action you had to take.</p></details></div>`:''}</section></div>
 <details class=reading><summary>Read more in your rule books</summary><p><strong>Racing Rules of Sailing 2025–2028</strong> (including corrections): ${l.pages}. The labels use the printed rulebook pages.</p><p><strong>The Rules in Practice 2025–2028</strong> by Bryan Willis: chapter ${l.chapter}${l.protest?' and chapter 18 (Protesting)':''}. The illustrations and explanations above are original practice scenarios.</p></details><div class=debrief-footer><button class=primary onclick="next()">${nextText()} →</button></div></article>`
}
function check(){
 if(!start||pick<0||records[idx])return
 records[idx]={pick,ok:pick===data[idx][4],time:((performance.now()-start)/1000).toFixed(1)}
 try{localStorage.sailingPilot1=JSON.stringify(records)}catch{saved=false}
 run=false;help=true;seek(1);panel()
 openDebrief()
}
function report(){
 run=false;review=true;$('train').className='';$('results').className='on'
 $('app').innerHTML=`<div class="card sheet"><small>Your progress</small><h1>Race debrief</h1><p>${saved?'Saved in this browser.':'Session only. Keep this page open.'} Times start at the first freeze and include replays. Guided calls are unscored.</p>
 ${modes.map((x,k)=>{let ids=[3*k,3*k+1,3*k+2],rs=ids.map(i=>records[i]).filter(Boolean);return `<h2>${x} · ${k===1?rs.length+' practised':rs.filter(r=>r.ok).length+' correct'} / 3</h2>${ids.map(i=>`<div class=score><strong>${topics[i%3]}</strong><span>${records[i]?(records[i].ok?'✓':'×')+' '+records[i].time+'s':'Unanswered'}</span><button onclick="show(${i})">${records[i]?'Review':'Try'} →</button></div>`).join('')}`}).join('')}
 <div class=report-note>${[6,7,8].some(i=>records[i]&&!records[i].ok)?'Revisit guided practice for '+[6,7,8].filter(i=>records[i]&&!records[i].ok).map(i=>topics[i%3].toLowerCase()).join(', ')+'.':'Compare your first calls with the changed situations in Assessment. Three decisions are a snapshot of performance. Keep practising to build lasting confidence.'}</div>
 <button class=primary onclick="show(Math.max(0,data.findIndex((_,i)=>!records[i])))">Back to training →</button><button id=reset onclick="resetAll()">Clear results and restart</button></div>`;scrollTo(0,0)
}
function resetAll(){if(confirm('Clear all nine answers in this browser?')){records={};try{localStorage.removeItem('sailingPilot1')}catch{}show(0)}}
const blue='#2265a7',red='#c65646',navy='#153e3e'
function positions(u){
 if(idx%3==0){let a=[145+144*u,336-144*u,45],b=[575-144*u,336-144*u,-45];return idx==6?[b,a]:[a,b]}
 if(idx%3==1){
 let f=u*(idx==1?.78:1),v=Math.min(1,Math.max(0,(f-.25)/.75)),h=45-90*v,k=h*Math.PI/180,R=96
 let a=f<.25?[320+200*f,310-200*f,45]:[370+R*(Math.cos(k)-Math.SQRT1_2),260+R*(Math.sin(k)-Math.SQRT1_2),h]
 let d=idx==7?48:idx==4?100:93
 return [a,[370+d+150*(1-u),260-96*Math.SQRT2+d+150*(1-u),-45]]
 }
 return idx==2?[[130+360*u,175,90],[40+395*u,250,90]]:idx==5?[[165+300*u,175,90],[141+300*u,250,90]]:[[54+373*u,175,90],[153+315*u,250,90]]
}
function momentAt(){
 if(idx%3==0)return 1
 if(idx%3==1)return 1
 let x=positions(0),y=positions(1)
 return Math.min(...x.map(([a,b],i)=>(510-Math.sqrt(180**2-(320-b)**2)-30-a)/(y[i][0]-a)))
}
let c
function path(d,fill,stroke,w=1){
 let p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
}
function circle(x,y,r,fill,stroke,w=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
function label(s,x,y,color=navy,size=16){c.font='bold '+size+'px system-ui';c.textAlign='center';c.fillStyle=color;c.fillText(s,x,y)}
function boat([x,y,h],i){
 let color=i?red:blue;c.save();c.translate(x,y);c.rotate(h*Math.PI/180)
 path('M-10 25L-24 92L0 35L24 92L10 25Z','#ffffff5e')
 path('M-12 0 Q-20 32 -31 58 M12 0Q20 32 31 58',null,'#ffffffce',2)
 c.shadowColor='#12475d70';c.shadowBlur=9;c.shadowOffsetY=5
 path('M0 -30Q21 -7 11 30L-11 30Q-21 -7 0 -30','#fff',navy,1.5);c.shadowColor='transparent'
 path('M0 -27Q17 -4 9 27H-9Q-17 -4 0 -27',color)
 path('M-7 1H7L6 22H-6Z',navy)
 c.scale(h<0?-1:1,1)
 path('M0 -24Q11 -14 6 -6L0 -8Z M0 -7Q16 0 13 23L0 15Z','white',navy,1)
 path('M3 -1L10 4L11 8L3 3Z',color);circle(-6,10,3.5,'#ffc969');circle(-6,20,3,'white');c.restore()
 let dx=idx%3==0?(h>0?-49:49):idx%3==1?(i?43:-43):0,dy=idx%3==2?(i?44:-44):0
 circle(x+dx,y+dy,18,color,'white',2);label('AB'[i],x+dx,y+dy+6,'white',18)
}
function draw(){
 if(review)return
 c=$('sea').getContext('2d');c.setTransform(2,0,0,2,0,0)
 let H=idx%3===2?520:430,g=c.createLinearGradient(0,0,720,H);g.addColorStop(0,'#dceee9');g.addColorStop(.55,'#c6e1dd');g.addColorStop(1,'#a9d0cc')
 c.fillStyle=g;c.fillRect(0,0,720,H)
 for(let i=0;i<720;i+=48)path('M'+i+' 0v'+H+' M0 '+i+'h720',null,'#ffffff75',1)
 for(let i=0;i<85;i++){let x=i*174.137%720,y=i*i*17.722%H;path('M'+x+' '+y+'q5 -3 10 0t10 0',null,'#ffffff65',1.3)}
 circle(649,65,43,'#f7fcf9','#ffffff',2);label('WIND',649,53,navy,15);path('M649 62V91M637 78L649 91L661 78',null,navy,4)
 let boats=positions(t)
 if(idx%3==2){
 c.setLineDash([10,7]);circle(510,320,180,'#ffffff20','#3a807a',2.4);c.setLineDash([])
 circle(510,320,17,'#ffb625','#80510c',2);circle(506,315,8,'#ffe47c');label('3 hull lengths',542,479,navy,17);label('MARK',510,350,navy,13)
 if(help){c.setLineDash([5,4]);boats.forEach(([bx,by],i)=>path('M'+(bx-30)+' 121V305',null,i?red:blue,2));c.setLineDash([]);label(t<momentAt()-.001?'Approach':idx===2?'A entered first · no overlap':idx===5?'B entered first · inside overlap':'B entered first · no overlap',255,60,navy,17)}
 }
 boats.forEach(([x,y,h],i)=>{
 c.beginPath();for(let j=0;j<=50;j++){let [a,b]=positions(t*j/50)[i];c.lineTo(a,b)}c.strokeStyle=i?'#c93c3299':'#1257b499';c.setLineDash([7,6]);c.lineWidth=2;c.stroke();c.setLineDash([])
 if(idx%3==0){c.save();c.translate(x,y);c.rotate(h*Math.PI/180);c.setLineDash([6,7]);path('M0 -35V-240',null,'#1b596688',2);c.restore()}
 })
 boats.forEach(boat)
 if(help&&idx%3==0)label(idx==6?'A · Starboard     /     B · Port':'A · Port     /     B · Starboard',360,66)
 if(help&&idx%3==1){let h=boats[0][2];label(Math.abs(h)<.1?'Head to wind':h>0?'Port tack':h<=-45?'Close-hauled':'Rule 13 applies',320,60)}
 if(t===1){c.fillStyle=navy;c.beginPath();c.roundRect(21,H-58,142,38,19);c.fill();label('Ⅱ   FREEZE',92,H-33,'white',15)}
 $('track').value=t*1000;$('clock').textContent=(t*5).toFixed(1)+'s';$('frame-caption').textContent=t===1?'Freeze · make your call':run?'Playing':'Paused'
}
function update(){
 $('play').innerHTML=icon(run?'<path stroke-width="4" d="M8 5v14M16 5v14"/>':'<path fill="currentColor" d="M7 4l12 8-12 8z"/>')
 $('play').ariaLabel=run?'Pause':'Play'
}
function seek(v){run=false;t=v;update();draw();if(t==1&&!start){start=performance.now();if($('check')){$('check').textContent='Check my call';$('check').disabled=pick<0}}}
function toggle(){if(t>=1)t=0;run=!run;last=performance.now();update()}
function frame(now){if(run){t+=Math.max(0,now-last)*rate/5000;last=now;if(t>=1)seek(1);else draw()}requestAnimationFrame(frame)}
show();requestAnimationFrame(frame)
