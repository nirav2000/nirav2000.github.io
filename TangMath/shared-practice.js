/* Tang Math local shared-engine Practice adapter. Authored application code only.
 * Not publisher asmgen files. Reuses the verified original teaching engines and trace controller.
 * Applied only after the private v3.1.2 HTML has passed its existing SHA-256 check.
 */
(function(root){
'use strict';
function sharedEngineSetup(){
 const candidates={'0:12':['Trace'],'0:13':['Trace'],'0:14':['Trace'],'0:15':['Trace'],'0:59':['Trace'],'0:60':['Trace'],'0:61':['Trace'],'4:32':['Standard_Algorithm_Add'],'4:33':['Standard_Algorithm_Subtract'],'4:78':['Standard_Algorithm_Add'],'4:79':['Standard_Algorithm_Subtract'],'5:16':['Standard_Algorithm_Multiply'],'5:17':['Standard_Algorithm_Multiply'],'5:102':['Standard_Algorithm_Add','Standard_Algorithm_Subtract'],'5:107':['Standard_Algorithm_Multiply']};
 const sharedPractice=Object.fromEntries(Object.entries(candidates).filter(([k,tools])=>{
  const [g,n]=k.split(':').map(Number),lesson=grades[g]?.[n-1];
  return !practice[k]&&lesson?.grade===g&&lesson?.lesson===n&&lesson.pageData.length>0&&lesson.pageData.every(p=>tools.includes(p.tool)&&available.includes(p.tool));
 }));
 if(Object.keys(sharedPractice).length!==15)throw Error('Shared-engine lesson coverage changed; review the adapter against the verified release.');
 function sharedPracticeFor(lesson){return !!lesson&&Object.hasOwn(sharedPractice,lesson.grade+':'+lesson.lesson)}
 function scaledInteger(value,places){
  if(!/^\d+$/.test(value)||!Number.isInteger(places)||places<0||places>8)throw Error('Unrecognised engine number data');
  const digits=BigInt(value).toString().padStart(places+1,'0');
  return places?digits.slice(0,-places)+'.'+digits.slice(-places):digits;
 }
 function numericPractice(tool,n){
  if(!Array.isArray(n)||typeof n[2]!=='string'||typeof n[3]!=='string')throw Error('Invalid arithmetic engine payload');
  const mul=tool==='Standard_Algorithm_Multiply',add=tool==='Standard_Algorithm_Add',sub=tool==='Standard_Algorithm_Subtract';
  if(!mul&&!add&&!sub)throw Error('Unexpected arithmetic tool');
  const a=scaledInteger(n[2],mul?n[4]:n[6]),b=scaledInteger(n[3],mul?n[5]:n[6]);
  const x=BigInt(n[2]),y=BigInt(n[3]),scale=mul?n[4]+n[5]:n[6],z=mul?x*y:add?x+y:x-y;
  if(z<0n)throw Error('Unexpected negative result');
  const answer=scaledInteger(z.toString(),scale);
  return {question:'Calculate '+a+(mul?' × ':add?' + ':' − ')+b+' = ?',type:'input',answers:[[answer,1]]};
 }
 async function startSharedPractice(){
  try{
   if(!sharedPracticeFor(selected)||!sharedPractice[selected.grade+':'+selected.lesson].includes(tool))throw Error('Unverified shared-engine preset');
   draw(entry);const at=practiceEpoch;
   $('practice-panel').hidden=false;
   $('source-note').textContent=tool.replaceAll('_',' ')+' · local shared-engine Practice';
   if(tool==='Trace'){
    // This is our local resolver input, not a captured lesson-specific asmgen.
    // The existing original trace resolver turns a paper-completion activity
    // into a spot/tally and digit-tracing board using the original engine numbers.
    const {practiceBoard}=TangModules('vendor/Tool/interactions/practiceBoard.js');
    const {InteractionHost}=TangModules('vendor/Tool/interactions/interactionHost.js');
    const raw={0:{question:'Complete the activity on paper.',type:'choice',answers:[['Done',1]]}};
    const resolved=practiceBoard({tool,cpa:$('cpa').value,selects:settings().selects,problemNumbers:entry.numbers,asmInfo:raw,grade:selected.grade,lesson:selected.lesson,page:pageIndex+1});
    if(resolved.spec?.kind!=='trace'||resolved.spec.preview!==true||!controller.getInteractionSpec?.({interaction:resolved.spec}))throw Error('Trace board unavailable: '+(resolved.reason||'invalid spec'));
    const root=document.createElement('div');root.className='practice-board';
    controller.interactionSpec=resolved.spec;
    try{root.innerHTML=localise(seeded(entry.seed,()=>controller.buildProblem('menu-main',clone(entry.numbers),$('cpa').value,false)).html)}finally{controller.interactionSpec=null}
    if(!root.firstElementChild)throw Error('Trace board markup unavailable');
    const label=document.createElement('p');label.textContent='Local tracing practice · copy the picture and trace/write the numbers. Completion, not handwriting recognition, is recorded.';
    $('practice-panel').replaceChildren(label,root);$('stage').hidden=true;
    practiceState={shared:true,questions:[],board:true,unavailable:false};
    const host=new InteractionHost({spec:resolved.spec,root,run:{id:'offline-shared-trace'},onComplete:()=>{if(at===practiceEpoch){complete=true;note('Tracing activity completed locally. Choose New problem to continue.');controls()}}});
    boardHost=host;await host.mount();if(at!==practiceEpoch||boardHost!==host){host.destroy();return}
    host.start();controls();note('Local shared-engine tracing · original board controller');return;
   }
   const q=numericPractice(tool,entry.numbers);
   practiceState={shared:true,questions:validatedQuestions({0:q}),board:false,unavailable:false};
   renderPracticeQuestions();controls();note('Local shared-engine Practice · exact numerical answer checking. After answering, use Next step for the original worked solution or New problem.');return 1;
  }catch(e){boardHost?.destroy();boardHost=null;$('stage').hidden=false;setUnavailable('Shared-engine Practice needs review: '+e.message)}
 }
}
function patch(html){
 if(typeof html!=='string'||html.includes('const sharedPractice=Object.fromEntries'))throw Error('Invalid or already patched generator');
 const replace=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Shared-engine hook mismatch: '+a);html=html.slice(0,i)+b+html.slice(i+a.length)};
 const source=sharedEngineSetup.toString(),body=source.slice(source.indexOf('{')+1,source.lastIndexOf('}'));
 const anchor='let alternate=null,selected=null,pageIndex=0,';
 replace(anchor,body+'\n'+anchor);
 replace("!practice[selected.grade+':'+selected.lesson];","(!practice[selected.grade+':'+selected.lesson]&&!sharedPracticeFor(selected));");
 replace("'Local lesson-specific Practice';","sharedPracticeFor(selected)?'Local shared-engine Practice (not original task replay)':'Local lesson-specific Practice';");
 replace("if(selected?.grade===6)return setUnavailable('Current live Pre-K Practice source is not available. Use the separate alternate preschool activities.');const file=", "if(selected?.grade===6)return setUnavailable('Current live Pre-K Practice source is not available. Use the separate alternate preschool activities.');if(!alternate&&sharedPracticeFor(selected))return startSharedPractice();const file=");
 replace("(practice[item.grade+':'+item.lesson]?' · Practice source':'')","(practice[item.grade+':'+item.lesson]?' · Practice source':sharedPracticeFor(item)?' · Shared-engine Practice':'')");
 replace('preschoolNames,practice,missing,alternateActivities:','preschoolNames,practice,sharedPractice,missing,alternateActivities:');
 replace('practice:practiceState&&{unavailable:practiceState.unavailable,','practice:practiceState&&{shared:!!practiceState.shared,unavailable:practiceState.unavailable,');
 return html;
}
root.TangSharedPractice=Object.freeze({patch,version:'3.1.3'});
})(globalThis);
