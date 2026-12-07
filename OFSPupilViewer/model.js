window.OFSModel=(function createModel(){
 const themes=[
 {id:"number",label:"Maths foundations",desc:"Place value, number bonds, operations and mental calculation",p:/\b(place value|number bonds?|partitioning|halv(?:ing|es)|doubl(?:ing|es)|times tables?|mental (?:maths|arithmetic|calculations?)|number facts?|four operations|rounding|roman numerals?|perimeter|area)\b/i},
 {id:"recall",label:"Recall & consolidation",desc:"Practice, revision, reinforcement or recall mentioned",p:/\b(recall|revisit|revise|revision|consolidat\w*|reinforc\w*|retain\w*|retriev\w*|regular practice|regular practise|number facts?|learn\w* by heart)\b/i},
 {id:"explain",label:"Explain & reason",desc:"Comprehension, reasoning, explanations and evidence",p:/\b(explain\w*|reasoning|justify|justification|quotations?|inference\w*|comprehension|support (?:his|her|their) answers?|evidence|writers['’] techniques|show(?:ing)? (?:his|her|their) working)\b/i},
 {id:"support",label:"Guided learning",desc:"Explicit references to prompts, support or reassurance",p:/\b(with (?:some |additional |adult |teacher |regular |extra )?(?:support|guidance|prompts?|reassurance|assistance|help)|(?:needs?|requires?|benefits? from|benefitting from|benefiting from|receiv\w*) (?:some |additional |extra |adult |regular |more |further )?(?:support|help|guidance|prompts?|reassurance|assistance)|guided group|work(?:s|ing)? with an adult)\b/i},
 {id:"pace",label:"Pace & fluency",desc:"Speed, time, fluency and completing tasks",p:/\b(work(?:ing)? (?:more )?(?:quickly|slowly|quicker|faster)|pace of (?:his|her|their) work|speed and accuracy|time (?:limit|allocated|to complete)|extra time|slow (?:in|to|at)|increase (?:his|her|their|the) (?:pace|speed|fluency)|develop\w* fluency|rapid recall|work at an appropriate speed)\b/i},
 {id:"checking",label:"Checking & accuracy",desc:"Checking work, reading questions, editing and errors",p:/\b(check(?:ing|s)? (?:through |over |back |all )?(?:his|her|their|the|your) (?:work|answers?|calculations?)|double check\w*|proof[- ]?read\w*|read\w* (?:the )?questions? carefully|carefully read\w* (?:the )?questions?|checking for|check for|self[- ]correct\w*|edit\w* (?:his|her|their|the) work|accuracy)\b/i},
 {id:"writing",label:"Writing & presentation",desc:"Handwriting, written work, vocabulary and sentence structure",p:/\b(handwriting|presentation of (?:his|her|their|written) work|sentence structure|punctuation|written work|creative writing|writing stamina|vocabulary|spelling)\b/i},
 {id:"focus",label:"Focus & organisation",desc:"Attention, instructions and organisation",p:/\b(focus\w*|concentrat\w*|distract\w*|organi[sz]\w*|follow\w* instructions|listen\w* attentively)\b/i},
 {id:"independent",label:"Independent work",desc:"Explicit independent work or growing independence; not a measured score",p:/\b(work(?:s|ed|ing)? (?:well |more |increasingly |successfully |effectively )?independently|independent (?:work|learning|learner)|(?:develop\w*|grow\w*|improv\w*|increas\w*) (?:his |her |their |greater |more )?independence|(?:more|increasingly|greater) independent|without (?:adult )?(?:support|help|assistance)|minimal (?:adult )?support)\b/i},
 {id:"progress",label:"Documented improvement",desc:"Explicit statements of improvement or progress",p:/\b(?:made|making|shown|showing|demonstrat\w*) (?:some |very |really |significant |excellent |great |good |steady |considerable |fantastic |pleasing |strong |positive )*(?:progress|improvement\w*)\b|\b(?:has|have) (?:greatly |steadily |significantly |considerably )?improved\b/i},
 {id:"music",label:"Music & performance",desc:"Instruments, choirs, ensembles and performances",p:/\b(bassoon|piano|orchestra|choir|ensemble|instrument\w*|music lessons?|musician\w*|verse speaking|drama|recital)\b/i},
 {id:"sport",label:"Sport & activities",desc:"Sport, swimming, hockey and robotics",p:/\b(swim\w*|hockey|football|cricket|rugby|robotics|sport\w*|basketball|badminton)\b/i},
 {id:"dest",label:"Future school mentioned",desc:"Possible destination or admission reference; manually verify wording",p:/\b(?:move(?:s|d|ing)? (?:on |onto |to )?(?:to )?|go(?:es|ing)? to |place at |offer from |scholarship (?:at|to) |accepted (?:at|into) )[^.!?]{0,70}\b(?:school|college|grammar|high school)\b|\b(?:future school|senior school|entrance exams?|school place|scholarship)\b/i}
 ];
 const norm=s=>String(s??"").replace(/&#(?:8239|160);|&nbsp;/gi," ").replace(/\s+/g," ").trim();
 function labelInfo(s){
  const a=String(s||"");let years=[];
  if(/\breception\b/i.test(a))years=[0];else{
    const m=[...a.matchAll(/\b(?:year\s*|y\s*)([1-8])(?:[a-z])?\b/gi)].map(x=>+x[1]);
    const pair=a.match(/\by\s*([1-8])\s*&\s*([1-8])\b/i);
    years=[...new Set(pair?[+pair[1],+pair[2]]:m)];
  }
  const term=/\bautumn\b/i.test(a)?"Autumn":/\bspring\b/i.test(a)?"Spring":/\bsummer\b/i.test(a)?"Summer":"Unspecified";
  const ay=a.match(/\b(1[89]|2[0-9])[-./](1[89]|2[0-9])\b/);
  const full=a.match(/\b(20[12]\d)\b/);
  let academic=ay&&+ay[2]===+ay[1]+1?"20"+ay[1]+"–"+ay[2]:"";
  if(!academic&&full&&term==="Summer")academic=(+full[1]-1)+"–"+full[1].slice(2);
  return {year:years.length===1?years[0]:null,years,term,academic};
 }
 function dateValue(s){
  const m=String(s).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2}):(\d{2}) (AM|PM)$/i);
  if(!m)return 0;
  return Date.UTC(+m[3],+m[1]-1,+m[2],(+m[4]%12)+(m[7].toUpperCase()==="PM"?12:0),+m[5],+m[6]);
 }
 function split(s){return s.split(/(?:[.!?]+(?:\s+|$)|[\r\n]+|•\s*)/).map(norm).filter(Boolean);}
 function parse(data){
  if(!data||Array.isArray(data)||typeof data!=="object")throw Error("Expected the original Firebase JSON object.");
  const names=Object.keys(data).sort((a,b)=>a.localeCompare(b));
  if(!names.length||names.length>10000)throw Error("Unexpected pupil count.");
  let total=0,nonblank=0,ignored=0,dupes=0;const pupils=[];
  for(const [i,name] of names.entries()){
   if(!Array.isArray(data[name]))throw Error("Expected arrays of report records.");
   const records=[],seen=new Set();
   for(const row of data[name]){
    if(!row||typeof row.Comment!=="string"||typeof row.Report!=="string"||typeof row.Date!=="string")throw Error("Unexpected report fields.");
    total++;const comment=norm(row.Comment);if(comment)nonblank++;
    const info=labelInfo(row.Report),date=dateValue(row.Date);
    if(!comment||/^[cC]{2,}$/.test(comment)){ignored++;continue;}
    const key=[info.year??info.years.join("&"),info.term,info.academic,comment.toLowerCase()].join("|");
    if(seen.has(key)){dupes++;continue;}seen.add(key);
    const sentences=split(row.Comment),hits={};
    for(const theme of themes){const evidence=sentences.filter(s=>theme.p.test(s));if(evidence.length)hits[theme.id]=evidence;}
    records.push({comment,report:row.Report,dateText:row.Date,date,...info,hits});
   }
   // Only infer a mixed year when an unambiguous report shares the explicit academic year.
   for(const r of records){if(r.year!==null||r.years.length!==2||!r.academic)continue;
    const candidates=[...new Set(records.filter(x=>x.academic===r.academic&&r.years.includes(x.year)).map(x=>x.year))];
    if(candidates.length===1){r.year=candidates[0];r.inferred=true;}
   }
   records.sort((a,b)=>(a.year??99)-(b.year??99)||(["Autumn","Spring","Summer","Unspecified"].indexOf(a.term)-["Autumn","Spring","Summer","Unspecified"].indexOf(b.term))||a.date-b.date);
   pupils.push({id:"P"+String(i+1).padStart(3,"0"),name,records});
  }
  return {pupils,total,nonblank,ignored,dupes};
 }
 function filterRecords(p,filter){
  const words=norm(filter.query).toLowerCase().split(/\s+/).filter(Boolean);
  return p.records.filter(r=>(filter.year==="all"||String(r.year)===String(filter.year)||(filter.year==="unknown"&&r.year===null))&&(!filter.term||filter.term==="all"||r.term===filter.term)&&(!filter.academic||filter.academic==="all"||r.academic===filter.academic)&&words.every(w=>(r.comment+" "+r.report).toLowerCase().includes(w)));
 }
 function match(p,records,selected,year){
  const evidence={};for(const id of selected){const rs=records.filter(r=>r.hits[id]);if(rs.length)evidence[id]=rs;}
  const matched=Object.keys(evidence);
  const later=p.records.filter(r=>r.year!==null&&r.year>year);
  return {p,records,evidence,matched,score:selected.length?matched.length/selected.length:0,later,follow:later.filter(r=>r.hits.independent||r.hits.progress),dest:later.filter(r=>r.hits.dest)};
 }
 function history(p){return Array.from({length:9},(_,year)=>p.records.filter(r=>r.year===year).length);}
 const scoreTypes=["CAT4 overall","CAT4 verbal","CAT4 quantitative","CAT4 non-verbal","CAT4 spatial","PTM","PTE"];
 function csvRows(text){
  const rows=[];let row=[],field="",quoted=false,closed=false;
  for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++;}else if(c==='"'){quoted=false;closed=true;}else field+=c;continue;}
   if(c===','||c==='\n'||c==='\r'){row.push(field);field="";closed=false;if(c!==','){if(c==='\r'&&text[i+1]==='\n')i++;if(row.some(x=>x.trim()))rows.push(row);row=[];}continue;}
   if(c==='"'&&!field&&!closed){quoted=true;continue;}if(closed)throw Error("Unexpected text after CSV quote");field+=c;
  }
  if(quoted)throw Error("Unclosed CSV quote");row.push(field);if(row.some(x=>x.trim()))rows.push(row);
  const keys=(rows.shift()||[]).map(s=>s.trim());if(keys.length!==5||new Set(keys).size!==5||!["pupil","schoolYear","academicYear","test","score"].every(k=>keys.includes(k)))throw Error("CSV headers must be pupil,schoolYear,academicYear,test,score.");
  return rows.map(r=>{if(r.length!==keys.length)throw Error("CSV row has wrong number of fields.");return Object.fromEntries(keys.map((k,i)=>[k,r[i]]));});
 }
 function importScores(text,pupils){
  const s=text.replace(/^\uFEFF/,"").trim(),input=s.startsWith("[")?JSON.parse(s):csvRows(s);
  if(!Array.isArray(input)||input.length>20000)throw Error("Expected a CSV or JSON score array (maximum 20,000 rows).");
  const lookup=new Map();for(const p of pupils){for(const k of [p.id,p.name]){const a=norm(k).toLowerCase();if(!lookup.has(a))lookup.set(a,[]);const v=lookup.get(a);if(!v.includes(p.id))v.push(p.id);}}
  const result=[],seen=new Map();let duplicates=0,unmatched=0;
  for(const [i,r] of input.entries()){
   const n=i+1;if(!r||typeof r!=="object"||Array.isArray(r))throw Error("Invalid score record "+n);
   const id=lookup.get(norm(r.pupil).toLowerCase()),year=Number(r.schoolYear),test=norm(r.test),raw=norm(r.score),score=Number(raw),a=norm(r.academicYear).match(/^(20\d{2})[-–/](\d{2}|20\d{2})$/);
   if(!norm(r.schoolYear)||!Number.isInteger(year)||year<0||year>8||!scoreTypes.includes(test)||!/^\d{1,3}(?:\.\d+)?$/.test(raw)||!Number.isFinite(score)||score<40||score>160||!a||Number(a[2].slice(-2))!==(Number(a[1])+1)%100)throw Error("Invalid year, test, academic year or standardised score in record "+n+".");
   if(!id||id.length!==1){unmatched++;continue;}
   const academic=a[1]+"–"+a[2].slice(-2),key=[id[0],year,test].join("|");
   if(seen.has(key)){const prev=seen.get(key);if(prev.score!==score||prev.academic!==academic)throw Error("Conflicting scores for the same pupil, school year and test in record "+n+". Provide one agreed score per pupil/test/year.");duplicates++;continue;}
   const row={id:id[0],year,academic,test,score};seen.set(key,row);result.push(row);
  }
  return {rows:result,unmatched,duplicates,input:input.length};
 }
 function stats(rows){const a=rows.map(r=>r.score).sort((a,b)=>a-b),n=a.length;return {n,mean:n?a.reduce((s,v)=>s+v,0)/n:null,median:n?(a[Math.floor((n-1)/2)]+a[Math.floor(n/2)])/2:null};}
 const scoreBands=[{label:"140+",lo:140,hi:Infinity},...Array.from({length:7},(_,i)=>{const lo=130-i*10;return {label:lo+"–"+(lo+9),lo,hi:lo+10};}),{label:"<70",lo:-Infinity,hi:70}];
 function distribution(left,right){const a=stats(left),b=stats(right);return {left:a,right:b,bands:scoreBands.map(x=>{const l=left.filter(r=>r.score>=x.lo&&r.score<x.hi).length,r=right.filter(r=>r.score>=x.lo&&r.score<x.hi).length;return {...x,l,r,lp:a.n?100*l/a.n:0,rp:b.n?100*r/b.n:0};})};}
 const passFields=[["AttToAtt","Attitude to attendance"],["ConfInLearn","Confidence in learning"],["FeelAboutSchool","Feelings about school"],["GWorkEthic","General work ethic"],["LearnSelfRegard","Learner self-regard"],["PrepForLearn","Preparedness for learning"],["RespToCurric","Response to curriculum"],["PerceivLearnCap","Perceived learning capability"],["Average","Exported average"]];
 function joinAssessments(bundle,pupils){
  if(bundle?.schema!=="ofs-assessments-v1"||!Array.isArray(bundle.pupils)||!Array.isArray(bundle.gl)||!Array.isArray(bundle.pass)||bundle.pupils.length>10000||bundle.gl.length>30000||bundle.pass.length>30000)throw Error("Invalid OFS assessment bundle");
  const byName=new Map();for(const p of pupils){const k=norm(p.name).normalize("NFKC").toLowerCase();if(!byName.has(k))byName.set(k,[]);byName.get(k).push(p);}
  const people=new Map(),reportLinks=new Set(),scores=[],passRows=[],glRows=[],seenGL=new Set(),seenPASS=new Set();
  for(const q of bundle.pupils){
   if(!q||typeof q.id!=="string"||!/^A\d+$/.test(q.id)||people.has(q.id)||typeof q.name!=="string"||!["M","F"].includes(q.gender))throw Error("Invalid assessment identity");
   const links=q.reportName&&q.identityStatus==="exact name match"?byName.get(norm(q.reportName).normalize("NFKC").toLowerCase()):null;
   const linked=links?.length===1?links[0]:null;if(linked&&reportLinks.has(linked.id))throw Error("Multiple assessment identities link to one pupil");if(linked)reportLinks.add(linked.id);
   people.set(q.id,{...q,id:linked?.id||q.id,archiveId:q.id,linked:!!linked,records:linked?.records||[]});
  }
  for(const r of bundle.gl){
   const person=people.get(r.pupilId);if(!person||!Number.isInteger(r.assessmentYear)||r.assessmentYear<2019||r.assessmentYear>2021||!(r.schoolYear===null||Number.isInteger(r.schoolYear)&&r.schoolYear>=0&&r.schoolYear<=8)||!r.scores||typeof r.scores!=="object")throw Error("Invalid GL assessment");
   const key=r.pupilId+"|"+r.assessmentYear;if(seenGL.has(key))throw Error("Duplicate pupil/test-year record");seenGL.add(key);
   const academic=(r.assessmentYear-1)+"–"+String(r.assessmentYear).slice(-2);
   glRows.push({...r,person,academic});
   for(const [test,score] of Object.entries(r.scores)){if(!scoreTypes.includes(test)||typeof score!=="number"||!Number.isFinite(score)||score<40||score>160)throw Error("Invalid assessment score");scores.push({id:person.id,archiveId:r.pupilId,year:r.schoolYear,academic,test,score,gender:person.gender,assessmentYear:r.assessmentYear,yearStatus:r.yearStatus});}
  }
  for(const r of bundle.pass){
   const person=people.get(r.pupilId);if(!person||!Number.isInteger(r.schoolYear)||r.schoolYear<0||r.schoolYear>8||!Array.isArray(r.periods)||!r.periods.length||!r.periods.every(x=>typeof x==="string")||!r.scores)throw Error("Invalid PASS profile");
   for(const [k] of passFields)if(typeof r.scores[k]!=="number"||!Number.isFinite(r.scores[k])||r.scores[k]<0||r.scores[k]>100)throw Error("Invalid PASS value");
   const signature=JSON.stringify([r.pupilId,r.schoolYear,passFields.map(([k])=>r.scores[k])]);if(seenPASS.has(signature))throw Error("Duplicate PASS profile");seenPASS.add(signature);
   passRows.push({...r,person});
  }
  return {people,scoreRows:scores,glRows,passRows,counts:bundle.counts,linked:reportLinks.size};
 }
 const catBatteryKeys=["CAT4 verbal","CAT4 quantitative","CAT4 non-verbal","CAT4 spatial"];
 function similarityReference(values,mode){
  const keys=mode==="batteries"?catBatteryKeys:mode==="overall"?["CAT4 overall"]:mode==="attainment"?["PTM","PTE"]:Object.keys(values);
  if(mode==="batteries"&&!keys.every(k=>Number.isFinite(values[k])))return {};
  return Object.fromEntries(keys.filter(k=>Number.isFinite(values[k])).map(k=>[k,values[k]]));
 }
 function scoreDistance(values,reference){
  const keys=Object.keys(reference).filter(k=>Number.isFinite(reference[k]));
  if(!keys.length||keys.some(k=>!Number.isFinite(values[k])))return null;
  return keys.reduce((sum,k)=>sum+Math.abs(values[k]-reference[k]),0)/keys.length;
 }
 function scoreProfiles(rows){
  const groups=new Map();
  for(const r of rows){const key=JSON.stringify([r.id,r.year,r.academic,r.assessmentYear??null]);let g=groups.get(key);if(!g){g={id:r.id,year:r.year,academic:r.academic,assessmentYear:r.assessmentYear,yearStatus:r.yearStatus,scores:{},conflicts:[]};groups.set(key,g);}if(g.conflicts.includes(r.test))continue;if(Object.hasOwn(g.scores,r.test)&&g.scores[r.test]!==r.score){delete g.scores[r.test];g.conflicts.push(r.test);}else g.scores[r.test]=r.score;}
  return [...groups.values()];
 }
 function pairDistance(x,y,rx,ry){return [x,y,rx,ry].every(Number.isFinite)?Math.hypot(x-rx,y-ry):null;}
 function referencePosition(values,v){if(!Number.isFinite(v)||!values.length)return null;return 100*(values.filter(x=>x<v).length+0.5*values.filter(x=>x===v).length)/values.length;}
 function currentCohort(raw){
  if(raw===undefined||raw===null)return null;
  if(raw.schemaVersion!==1||!Number.isInteger(raw.schoolYear)||raw.schoolYear<0||raw.schoolYear>8||typeof raw.academicYear!=="string"||typeof raw.source!=="string"||!Array.isArray(raw.peers)||raw.peers.length>200)throw Error("Invalid current cohort");
  const ids=new Set(),peers=[];
  for(const r of raw.peers){
   if(!r||!/^C\d+$/.test(r.id)||ids.has(r.id)||typeof r.name!=="string"||!r.name.trim()||r.name.length>100||!r.scores||typeof r.scores!=="object"||Array.isArray(r.scores)||typeof r.note!=="string")throw Error("Invalid current cohort identity");
   ids.add(r.id);const scores={},usable={};
   for(const [test,v] of Object.entries(r.scores)){
    if(!scoreTypes.includes(test)||!v||!Number.isFinite(v.value)||v.value<40||v.value>160||!["reported","uncertain","calculated"].includes(v.status))throw Error("Invalid reported score");
    scores[test]={value:v.value,status:v.status};if(v.status!=="uncertain")usable[test]=v.value;
   }
   peers.push({id:r.id,name:r.name,records:[],current:true,schoolYear:raw.schoolYear,academic:raw.academicYear,scores,usable,reportedMaths:typeof r.reportedMaths==="string"?r.reportedMaths:"",note:r.note});
  }
  return {schoolYear:raw.schoolYear,academic:raw.academicYear,source:raw.source,peers};
 }
 function relativeCounts(values,reference){
  const a=values.filter(Number.isFinite),has=Number.isFinite(reference),s=stats(a.map(score=>({score})));
  return {...s,min:a.length?Math.min(...a):null,max:a.length?Math.max(...a):null,below:has?a.filter(v=>v<reference).length:null,equal:has?a.filter(v=>v===reference).length:null,above:has?a.filter(v=>v>reference).length:null};
 }
 function profileCalendar(p){
  if(Number.isInteger(p.assessmentYear))return p.assessmentYear;
  const s=String(p.academic||"").match(/^(20\d{2})[-–/](\d{2}|20\d{2})$/);
  if(!s)return null;const n=Number(s[1])+1;return n%100===Number(s[2].slice(-2))?n:null;
 }
 function longitudinal(profiles,options){
  const {test,startYear="all",startCalendar="all",endYear="all",endCalendar="all",rule="below",reference=null,tolerance=10,referenceProfile={}}=options;
  const valid=profiles.filter(p=>!p.current&&Number.isFinite(p.scores[test])&&profileCalendar(p)!==null);
  const startOK=p=>(startYear==="all"||p.year===Number(startYear))&&(startCalendar==="all"||profileCalendar(p)===Number(startCalendar));
  const baseline=valid.filter(startOK).sort((a,b)=>profileCalendar(a)-profileCalendar(b)||(a.year??99)-(b.year??99)||a.id.localeCompare(b.id));
  const byId=new Map();for(const p of valid){if(!byId.has(p.id))byId.set(p.id,[]);byId.get(p.id).push(p);}
  const compare=(a,b)=>profileCalendar(a)-profileCalendar(b)||(a.year??99)-(b.year??99);
  const matches=p=>rule==="any"?true:rule==="profile"?(scoreDistance(p.scores,referenceProfile)??Infinity)<=tolerance:Number.isFinite(reference)&&(rule==="within"?Math.abs(p.scores[test]-reference)<=tolerance:p.scores[test]<=reference);
  function make(p){
   const later=(byId.get(p.id)||[]).filter(r=>profileCalendar(r)>profileCalendar(p)&&(p.year===null||r.year===null||r.year>p.year)&&(endYear==="all"||r.year===Number(endYear))&&(endCalendar==="all"||profileCalendar(r)===Number(endCalendar))).sort(compare);
   // If duplicate observations somehow share the latest calendar/year, do not silently select conflicting results.
   const last=later.at(-1)||null;
   return {id:p.id,start:p,later,last,change:last?last.scores[test]-p.scores[test]:null};
  }
  function unique(rows){const seen=new Set();return rows.filter(p=>{if(seen.has(p.id))return false;seen.add(p.id);return true;});}
  const all=unique(baseline).map(make),selected=unique(baseline.filter(matches)).map(make);
  return {all,selected,baselineObservations:baseline.length,matchingObservations:baseline.filter(matches).length};
 }
 function attainmentSummary(profiles,test){
  const pairs=profiles.filter(p=>!p.current&&Number.isFinite(p.scores["CAT4 overall"])&&Number.isFinite(p.scores[test])).map(p=>({...p,gap:p.scores[test]-p.scores["CAT4 overall"]}));
  return {pairs,...relativeCounts(pairs.map(p=>p.gap),0)};
 }
 function catAudit(scores){
  const keys=["CAT4 quantitative","CAT4 verbal","CAT4 non-verbal","CAT4 spatial"];
  if(!keys.every(k=>Number.isFinite(scores?.[k]))||!Number.isFinite(scores?.["CAT4 overall"]))return null;
  const mean=keys.reduce((n,k)=>n+scores[k],0)/4,exported=scores["CAT4 overall"],difference=exported-mean;
  return {mean,exported,difference,flag:Math.abs(difference)>1};
 }
 function referenceReports(raw){
  if(raw==null)return [];
  if(raw.schemaVersion!==1||!Array.isArray(raw.terms)||raw.terms.length>60)throw Error("Invalid reference school report archive");
  const seen=new Set();
  for(const t of raw.terms){
   const key=t.schoolYear+"|"+t.term;
   if(!Number.isInteger(t.schoolYear)||t.schoolYear<0||t.schoolYear>8||!["Autumn","Spring","Summer"].includes(t.term)||seen.has(key)||typeof t.academicYear!=="string"||typeof t.sourceFile!=="string"||!Number.isInteger(t.pageStart)||!Number.isInteger(t.pageEnd)||t.pageStart<1||t.pageEnd<t.pageStart||!Array.isArray(t.sections)||!Array.isArray(t.pages))throw Error("Invalid or duplicate reference report term");
   seen.add(key);
   for(const s of t.sections)if(typeof s.title!=="string"||!Number.isInteger(s.page)||s.page<t.pageStart||s.page>t.pageEnd||!(s.effort===null||typeof s.effort==="string"&&/^\d+(?:\.\d+)?$/.test(s.effort))||!Array.isArray(s.ratings)||!Array.isArray(s.textBlocks)||s.ratings.some(r=>typeof r.label!=="string"||typeof r.rating!=="string"||!["attainment","behaviour"].includes(r.kind))||s.textBlocks.some(b=>typeof b.kind!=="string"||typeof b.text!=="string"))throw Error("Invalid school report section");
   if(t.pages.some(p=>!Number.isInteger(p.page)||typeof p.text!=="string"))throw Error("Invalid report page");
  }
  return [...raw.terms].sort((a,b)=>a.schoolYear-b.schoolYear||["Autumn","Spring","Summer"].indexOf(a.term)-["Autumn","Spring","Summer"].indexOf(b.term));
 }
 return {themes,norm,labelInfo,dateValue,parse,filterRecords,match,history,scoreTypes,importScores,stats,distribution,passFields,joinAssessments,scoreDistance,scoreProfiles,pairDistance,referencePosition,currentCohort,relativeCounts,profileCalendar,longitudinal,attainmentSummary,catAudit,referenceReports,catBatteryKeys,similarityReference};
})();
