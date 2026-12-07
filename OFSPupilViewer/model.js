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
 return {themes,norm,labelInfo,dateValue,parse,filterRecords,match};
})();
