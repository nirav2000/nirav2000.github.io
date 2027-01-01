const $=id=>document.getElementById(id), modes=['Baseline','Learn','Assessment'],topics=['Crossing courses','A tight tack','The leeward mark'],refs=['10 · 14','12 · 13 · 15','18.2(a)'],chap=[7,7,11]
const data=[
['A','The boats are on a collision course. Both hold their headings.','Who must keep clear?',['Blue A','Red B','The slower boat'],0,'Blue A has the wind on her port (left) side. Red B has it on her starboard (right) side. On opposite tacks, port keeps clear of starboard. Both must avoid contact if reasonably possible.'],
['B','A is turning across your bow. At the freeze, A has passed head to wind but has yet to reach close-hauled.','Who must keep clear now?',['B, because A is ahead','A, until close-hauled','Whichever boat is faster'],1,'Rule 13 applies from just after A passes head to wind until she reaches a close-hauled course. During this interval rules 10, 11 and 12 do not apply.'],
['A','Both boats will leave the yellow mark to starboard. Watch the first bow reach the zone and compare it with the later overlap.','Who owes mark-room at the freeze?',['A owes B','Neither boat','B owes A'],2,'At first zone entry there was no overlap. B must continue to give A mark-room despite the later overlap. Neither boat has left the zone or passed head to wind, and mark-room has yet to be given.'],
['B','Look forward along your red bow. The wind comes from your right. Blue is on port and isn’t keeping clear. Contact is now avoidable only if you act.','What should you do?',['Hold course whatever happens','Manoeuvre to avoid contact','Hail “Starboard” and wait'],1,'Being on starboard gives B right of way. Once it is clear that A is failing to keep clear, B must act to avoid contact if reasonably possible. A warning alone cannot steer the boat.'],
['A','Watch the bow cross the head-to-wind position. A finishes the tack clear ahead of B, acquiring right of way through her own turn.','What must A initially give B?',['Room to keep clear','A full two hull lengths','Nothing once clear ahead'],0,'At close-hauled, rule 13 ends. B is clear astern and must keep clear under rule 12. Rule 15 requires A to give B space to respond promptly in a seamanlike way. There is no fixed distance.'],
['B','Follow the stern line as the first bow reaches the dashed circle. B is already inside and overlapped. Both will leave the mark to starboard.','Who must give mark-room?',['B, because B enters first','Neither until they turn','A, the outside boat'],2,'B reaches the circle first and B’s bow is already forward of A’s stern line. B is between A and the mark. A must give B mark-room. That alone does not decide right of way.'],
['A','The boats have swapped sides. You hold course on blue. Red is approaching on a collision course.','Which call to your helm is accurate?',['“We’re port. Keep clear.”','“We’re starboard. Watch red and avoid contact if needed.”','“We have rights because we’re blue.”'],1,'A now has wind on her right side looking towards the bow. B is on port and must keep clear. Watch B’s response and act under rule 14 if necessary.'],
['B','A has just reached close-hauled clear ahead. You respond promptly, but A has left you no seamanlike way to keep clear.','Which rule did A break on acquiring right of way?',['13, until her sails fill','12, because she is ahead','15, by leaving too little room'],2,'Close-hauled ends rule 13 even with sails still flapping. A acquired right of way through her own tack but failed to give B initial room to keep clear. Take avoiding action if reasonably possible.'],
['B','Both will leave the mark to starboard. B is on the inside track. Watch the first entry carefully.','Which fact decides the initial entitlement?',['B enters clear ahead, so A owes B mark-room','A later overlaps, so B owes A mark-room','B is closer to the mark at the end'],0,'B’s bow reaches the circle before A has an overlap. Rule 18.2(a)(2) gives B the entitlement. A’s later overlap cannot reverse it here. Mark-room and right of way are separate questions.']
]
let idx=0,t=0,run=false,rate=1,pick=-1,help=false,last=0,start=0,records={},saved=true,review=false
try{records=JSON.parse(localStorage.sailingPilot1||'{}');idx=data.findIndex((_,i)=>!records[i]);if(idx<0)idx=0}catch{saved=false}
const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+d+'</svg>'
const replay=icon('<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>')
function show(i=idx){
 idx=i;review=false;let m=Math.floor(i/3),n=i%3
 $('train').className='on';$('results').className=''
 $('app').innerHTML=`<div class=row><div><small>Racing rules &nbsp; / &nbsp; GP14</small><h1>${topics[n]}</h1></div><nav>${modes.map((x,k)=>`<button class="${k===m?'on':''}" onclick="show(${[0,1,2].map(a=>3*k+a).find(a=>!records[a])??3*k})">${k+1}. ${x}</button>`).join('')}</nav></div>
 <section><article><canvas id=sea width=1440 height=860 aria-label="Two racing dinghies viewed from above. Wind blows down the screen."></canvas>
 <div class=controls><button id=play onclick="toggle()"></button><button aria-label="Replay" onclick="seek(0);toggle()">${replay}</button><input type=range aria-label="Scrub through incident" min=0 max=1000 value=0 oninput="seek(this.value/1000)" id=track><span id=clock></span><select aria-label="Playback speed" onchange="rate=+this.value">${[.25,.5,1,1.5].map(r=>`<option value="${r}" ${rate==r?'selected':''}>${r}×</option>`).join('')}</select></div></article>
 <aside id=question aria-live=polite></aside></section>
 <div class="row foot"><span>Pilot v0.1.0 &nbsp; · &nbsp; RRS 2025–2028 &nbsp; · &nbsp; ${m==1?'Guided practice':'First answers count'} </span><button onclick="report()">All scenarios & scores ↗</button></div>`
 pick=records[i]?.pick??-1;help=m===1;start=0;panel();seek(0);toggle();window.scrollTo(0,0)
}
function panel(){
 let [boat,info,q,choices,correct,why]=data[idx],r=records[idx],n=idx%3,m=Math.floor(idx/3)
 $('question').innerHTML=`<div class=row><strong><span class="dot ${boat=='B'?'red':''}">${boat}</span> &nbsp;You’re ${boat=='A'?'blue':'red'}</strong><small>${n+1} of 3</small></div><div class=line><div style="width:${(n+1)*100/3}%"></div></div>
 ${m==1?'<small>RRS '+refs[n]+'</small>':''}<p>${info}</p><h2>${q}</h2>
 ${choices.map((x,j)=>`<button class="choice ${r?j==correct?'good':j==pick?'bad':'':j==pick?'chosen':''}" ${r?'disabled':''} aria-pressed="${j==pick}" onclick="pick=${j};panel()"><b>${r&&j==correct?'✓':r&&j==pick?'×':'ABC'[j]}</b>${x}</button>`).join('')}
 ${r?`<div class=note><strong>${r.ok?'Correct':'Review this call'} · RRS ${refs[n]}</strong><br>${why}</div>
 ${idx==7?'<div class=note>Say it aloud. You intend to protest A, who is within earshot. No one is in danger and there is no injury or serious damage. What do you hail, and when?<details><summary>Check your hail</summary>Hail “Protest!” at the first reasonable opportunity. A GP14 needs no red flag under standard RRS 60.2(a)(1). “Starboard!” alone is insufficient. Note the sail number, timing and avoiding action. Check the sailing instructions and deliver your written protest within the time limit under 60.3. See chapter 18.</details></div>':''}
 <button onclick="seek(${momentAt()});help=true;draw();window.scrollTo(0,0)">↶ Show key moment</button>
 <details><summary>Other boat’s view & reading</summary><p>${['Look along the other bow. The same wind now comes across the opposite side.','From '+(boat=='A'?'B, look for space to manoeuvre once A reaches close-hauled.':'A, allow B room when you acquire right of way.') ,'From the other cockpit, identify any overlap at entry before considering who must keep clear.'][n]}</p>Racing Rules of Sailing, Part 2, ${['pp. 16–17','pp. 16–17','pp. 18–19'][n]}. The Rules in Practice, chapter ${chap[n]}.</details>
 <button class=primary onclick="${idx==8?'report()':'show('+(idx+1)+')'}">${idx==8?'See results':n==2?'Go to '+modes[m+1]:'Next scenario'} &nbsp; →</button>`:
 `<button class=primary id=check onclick="check()" ${pick<0||!start?'disabled':''}>${start?'Check my call':'Watch to the freeze…'}</button>`}`
}
function check(){
 if(!start||pick<0||records[idx])return
 records[idx]={pick,ok:pick==data[idx][4],time:((performance.now()-start)/1000).toFixed(1)}
 try{localStorage.sailingPilot1=JSON.stringify(records)}catch{saved=false}
 run=false;help=true;seek(1);panel()
}
function report(){
 run=false;review=true;$('train').className='';$('results').className='on'
 $('app').innerHTML=`<div class=sheet><small>Personal results</small><h1>Race debrief</h1><p>${saved?'Saved in this browser.':'Session only. Keep this page open.'} Times run from the first freeze to submission, including replays. Guided calls are unscored.</p>
 ${modes.map((x,k)=>{let ids=[3*k,3*k+1,3*k+2],rs=ids.map(i=>records[i]).filter(Boolean);return `<h2>${x} · ${k==1?rs.length+' practised':rs.filter(r=>r.ok).length+' correct'} / 3</h2>${ids.map(i=>`<div class="row score"><strong>${topics[i%3]}</strong><span>${records[i]?(records[i].ok?'✓':'×')+' '+records[i].time+'s':'Unanswered'}</span><button onclick="show(${i})">${records[i]?'Review':'Try'} →</button></div>`).join('')}`}).join('')}
 <div class=note>${[6,7,8].some(i=>records[i]&&!records[i].ok)?'Revisit guided practice for '+[6,7,8].filter(i=>records[i]&&!records[i].ok).map(i=>topics[i%3].toLowerCase()).join(', ')+'.':'Compare your first calls with the changed situations in Assessment. Three decisions are a snapshot of performance, not proof of mastery.'}</div>
 <button class=primary onclick="show(Math.max(0,data.findIndex((_,i)=>!records[i])))">Back to training →</button><button id=reset onclick="resetAll()">Clear results and restart</button></div>`;scrollTo(0,0)
}
function resetAll(){if(confirm('Clear all nine answers in this browser?')){records={};try{localStorage.removeItem('sailingPilot1')}catch{}show(0)}}
const blue='#165abc',red='#d94433',navy='#10384c'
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
 let g=c.createLinearGradient(0,0,640,490);g.addColorStop(0,'#c3f0e8');g.addColorStop(.6,'#97dcdf');g.addColorStop(1,'#72c5d5')
 c.fillStyle=g;c.fillRect(0,0,720,430)
 for(let i=0;i<720;i+=48)path('M'+i+' 0v430 M0 '+i+'h720',null,'#ffffff50',1)
 for(let i=0;i<340;i++){let x=i*174.137%720,y=i*i*17.722%430;path('M'+x+' '+y+'q5 -3 10 0t10 0',null,'#ffffff4d',1.2)}
 for(let j=0;j<6;j++){c.save();c.translate(-j*13,-j*9);path('M-10 162Q57 153 70 98T146 50Q211 44 239 -10',null,'#448fa535',1.5);c.restore()}
 circle(649,65,43,'#f5fffbd9','#ffffff',2);label('WIND',649,53,navy,14);path('M649 62V91M637 78L649 91L661 78',null,navy,4)
 let boats=positions(t)
 if(idx%3==2){
 c.setLineDash([10,7]);circle(510,320,180,'#ffffff24','#28788b',2);c.setLineDash([])
 circle(510,320,17,'#ffb625','#80510c',2);circle(506,315,8,'#ffe47c');label('3 hull lengths',582,365)
 if(help){c.setLineDash([5,4]);boats.forEach(([bx,by],i)=>path('M'+(bx-30)+' 121V305',null,i?red:blue,2));c.setLineDash([]);label(t<momentAt()-.001?'Approach':'Zone entered',146,65)}
 }
 boats.forEach(([x,y,h],i)=>{
 c.beginPath();for(let j=0;j<=50;j++){let [a,b]=positions(t*j/50)[i];c.lineTo(a,b)}c.strokeStyle=i?'#c93c3299':'#1257b499';c.setLineDash([7,6]);c.lineWidth=2;c.stroke();c.setLineDash([])
 if(idx%3==0){c.save();c.translate(x,y);c.rotate(h*Math.PI/180);c.setLineDash([6,7]);path('M0 -35V-240',null,'#1b596688',2);c.restore()}
 })
 boats.forEach(boat)
 if(help&&idx%3==0)label(idx==6?'A · Starboard     /     B · Port':'A · Port     /     B · Starboard',360,66)
 if(help&&idx%3==1){let h=boats[0][2];label(Math.abs(h)<.1?'Head to wind':h>0?'Port tack':h<=-45?'Close-hauled':'Rule 13 applies',320,60)}
 if(t===1){c.fillStyle=navy;c.beginPath();c.roundRect(21,372,142,38,19);c.fill();label('Ⅱ   FREEZE',92,397,'white',15)}
 $('track').value=t*1000;$('clock').textContent=(t*5).toFixed(1)+'s'
}
function update(){
 $('play').innerHTML=icon(run?'<path stroke-width="4" d="M8 5v14M16 5v14"/>':'<path fill="currentColor" d="M7 4l12 8-12 8z"/>')
 $('play').ariaLabel=run?'Pause':'Play'
}
function seek(v){run=false;t=v;update();draw();if(t==1&&!start){start=performance.now();if($('check')){$('check').textContent='Check my call';$('check').disabled=pick<0}}}
function toggle(){if(t>=1)t=0;run=!run;last=performance.now();update()}
function frame(now){if(run){t+=Math.max(0,now-last)*rate/5000;last=now;if(t>=1)seek(1);else draw()}requestAnimationFrame(frame)}
show();requestAnimationFrame(frame)
