import {spelling, writtenPitch, noteName, KEYS, diatonic} from './core.mjs?v=3.0.3';
const CLEF_PATHS={treble:'M314 801Q300 854 291.0 906.0Q282 958 282 1012Q282 1059 288.5 1100.5Q295 1142 307 1177Q320 1217 341.0 1252.5Q362 1288 385.5 1311.0Q409 1334 427 1334Q451 1334 493 1249Q514 1206 524.0 1156.0Q534 1106 534 1049Q534 978 515.0 907.5Q496 837 459.5 775.0Q423 713 372 666L407 498Q422 500 432.0 501.0Q442 502 447 502Q508 502 556.0 467.5Q604 433 632.5 377.0Q661 321 661 254Q661 177 621.5 115.5Q582 54 503 25Q508 8 532 -117Q538 -147 541.0 -164.5Q544 -182 545.0 -195.0Q546 -208 546 -225Q546 -275 521.5 -314.5Q497 -354 455.5 -376.0Q414 -398 363 -398Q311 -398 271.0 -378.5Q231 -359 208.0 -324.5Q185 -290 185 -245Q185 -197 211.5 -165.0Q238 -133 287 -133Q329 -133 355.5 -163.5Q382 -194 382 -236Q382 -272 357.0 -299.0Q332 -326 292 -326H282Q308 -365 364 -365Q433 -365 472.0 -320.0Q511 -275 511 -205Q511 -188 507.0 -159.5Q503 -131 493 -91Q483 -51 477.5 -25.0Q472 1 470 12Q436 2 390 2Q304 2 222 52Q142 102 96.0 184.0Q50 266 50 361Q50 451 91 530Q132 609 192.5 675.0Q253 741 314 801ZM341 826Q364 838 390.0 870.5Q416 903 440.0 945.0Q464 987 479.0 1029.5Q494 1072 494 1106Q494 1142 483.0 1163.0Q472 1184 445 1184Q421 1184 398.5 1162.0Q376 1140 358.5 1103.5Q341 1067 331.0 1022.0Q321 977 321 930Q321 898 327.5 872.0Q334 846 341 826ZM398 379Q371 373 347.0 353.5Q323 334 308.5 306.5Q294 279 294 248Q294 223 307.0 196.5Q320 170 339 154Q352 142 365 136Q380 129 380 123Q380 120 370 117Q332 126 301.5 151.0Q271 176 253.5 211.5Q236 247 236 287Q236 330 253.5 370.0Q271 410 302.5 442.0Q334 474 374 490L345 641Q229 547 174.5 456.5Q120 366 120 277Q120 212 154.0 156.0Q188 100 247.0 65.5Q306 31 380 31Q400 31 420.5 35.0Q441 39 464 45ZM495 55Q593 97 593 227Q593 270 571.0 305.5Q549 341 512.0 362.0Q475 383 429 383Z',bass:'M50 123Q216 231 288 301Q336 348 373.0 408.5Q410 469 431.5 536.0Q453 603 453 669Q453 728 435.0 773.5Q417 819 383.0 845.0Q349 871 302 871Q284 871 264.5 867.0Q245 863 224 855Q181 839 158.0 813.5Q135 788 135 765Q135 756 143.0 752.0Q151 748 158 748Q168 748 183 752Q190 754 196.5 755.0Q203 756 210 756Q248 756 272.0 733.5Q296 711 296 674Q296 638 266.0 612.0Q236 586 195 586Q146 586 111.0 617.0Q76 648 76 697Q76 756 109.0 802.0Q142 848 198.5 874.0Q255 900 324 900Q400 900 460.0 867.0Q520 834 555.5 776.5Q591 719 591 646Q591 551 538 464Q511 419 476.5 379.0Q442 339 389.0 297.5Q336 256 256.0 208.0Q176 160 57 101ZM687 809Q710 809 726.0 793.0Q742 777 742 754Q742 731 726.0 715.5Q710 700 687 700Q664 700 648.0 715.5Q632 731 632 754Q632 777 648.0 793.0Q664 809 687 809ZM687 589Q710 589 726.0 573.0Q742 557 742 534Q742 511 726.0 495.5Q710 480 687 480Q664 480 648.0 495.5Q632 511 632 534Q632 557 648.0 573.0Q664 589 687 589Z'};
const ink='#263e49', muted='#647984';
const line=(x,y,x2,y2,c=ink,w=1)=>`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"/>`;
const text=(x,y,s,size=13,fill=ink,extra='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;
const bottomIndex=clef=>clef==='treble'?diatonic('E',4):diatonic('G',2);
const yOf=(clef,d,bottom)=>bottom-(d-bottomIndex(clef))*6;
function clefSvg(clef,x,bottom){let tr=clef==='treble'?`translate(${x-18} ${bottom+12}) scale(.064 -.064)`:`translate(${x-21} ${bottom+7}) scale(.064 -.064)`;return `<path d="${CLEF_PATHS[clef]}" fill="${ink}" transform="${tr}"/>`}
function keyGlyph(acc,x,y){return text(x,y+6,acc===1?'♯':'♭',24,ink,'font-family="serif" text-anchor="middle"')}
function keySig(clef,key,x,bottom){const count=KEYS.find(k=>k[0]===key)?.[1]||0;let names=count>0?(clef==='treble'?['F5','C5','G5','D5','A4','E5','B4']:['F3','C3','G3','D3','A2','E3','B2']):(clef==='treble'?['B4','E5','A4','D5','G4','C5','F4']:['B2','E3','A2','D3','G2','C3','F2']);return names.slice(0,Math.abs(count)).map((a,i)=>keyGlyph(Math.sign(count),x+i*13,yOf(clef,diatonic(a[0],+a[1]),bottom))).join('')}
function noteGlyph(n,x,bottom,{fingers=false,labels=false,status='',showAcc=false,fingerShift=0}={}){
 let y=yOf(n.clef,n.d,bottom),out='',color=status==='correct'?'#24895d':status==='missed'||status==='wrong'?'#c34e56':status==='late'?'#b58122':ink,top=bottom-48;
 if(n.rest){const cy=bottom-24;if(n.dur>=2)return `<rect x="${x-8}" y="${n.dur>=3?cy-1:cy-7}" width="16" height="6" fill="${ink}"/>`+(n.dur===3?'<circle cx="'+(x+12)+'" cy="'+cy+'" r="2.2" fill="'+ink+'"/>':'');
  if(n.dur===1)return `<path d="M${x-1} ${cy-18}l9 13 -9 8 7 8 -8 -3 4 9" fill="none" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>`;
  return `<circle cx="${x-4}" cy="${cy-9}" r="4" fill="${ink}"/><path d="M${x-4} ${cy-8}q8 6 11-3l-9 27" fill="none" stroke="${ink}" stroke-width="2"/>`+(n.dur===.25?`<circle cx="${x-7}" cy="${cy+1}" r="3" fill="${ink}"/>`:'');
 }
 for(let l=bottom+12;l<=y+.1;l+=12)out+=line(x-13,l,x+13,l,ink,1.4);
 for(let l=top-12;l>=y-.1;l-=12)out+=line(x-13,l,x+13,l,ink,1.4);
 if(showAcc&&n.acc)out+=keyGlyph(n.acc,x-18,y);
 let open=n.dur>=2,up=y>=bottom-24,sx=x+(up?6:-6),sy=y+(up?-32:32),hasStem=n.dur<4;
 out+=`<ellipse data-note="${n.id}" class="note-mark" cx="${x}" cy="${y}" rx="${n.dur>=4?9:7.5}" ry="5.3" transform="rotate(-16 ${x} ${y})" fill="${open?'#faf8ef':color}" stroke="${color}" stroke-width="1.8"/>`;
 if(hasStem)out+=line(sx,y,sx,sy,color,1.7);
 for(let i=0;i<(n.dur===.25?2:n.dur===.5?1:0);i++){let yy=sy+(up?1:-1)*i*7;out+=`<path d="M${sx} ${yy}q${up?17:15} ${up?8:-8} 7 ${up?22:-22}" fill="none" stroke="${color}" stroke-width="2"/>`}
 if(n.dur===1.5||n.dur===3)out+=`<circle cx="${x+13}" cy="${y+(Math.round((bottom-y)/6)%2===0?-4:0)}" r="2.2" fill="${color}"/>`;
 if(n.art==='staccato')out+=`<circle cx="${x}" cy="${y+(up?12:-12)}" r="2.3" fill="${ink}"/>`;
 if(n.art==='accent')out+=text(x,y+(up?20:-15),'›',20,ink,'text-anchor="middle"');
 if(fingers&&n.finger)out+=text(x+fingerShift,bottom+32+(y>bottom+12?y-bottom:0),String(n.finger),13,n.shift?'#c27821':muted,'text-anchor="middle" font-weight="bold"');
 if(labels)out+=text(x,bottom+48+(y>bottom+12?y-bottom:0),n.name,12,muted,'text-anchor="middle"');
 return out;
}
export function renderNotation(ex,opts={}){
 const {scroll=false,marks={},fingers=false,labels=false,single=false,barsPerLine=4}=opts,plays=ex.notes.filter(n=>!n.rest),clefs=ex.hands==='both'||ex.hands==='alternate'?['treble','bass']:ex.hands==='left'?['bass']:['treble'];
 const perLine=scroll?ex.bars:Math.min(barsPerLine,ex.bars),beats=ex.metre.beats, keycount=Math.abs(KEYS.find(k=>k[0]===ex.key)?.[1]||0), left=92+keycount*13;
 const tight=plays.some(n=>n.dur===.25)?78:plays.some(n=>n.dur===.5)?58:44;
 const barWidth=single?220:Math.max(130,beats*tight+24), width=left+perLine*barWidth+12;
 let out='';
 for(let first=0;first<ex.bars;first+=perLine){
   const last=Math.min(first+perLine,ex.bars),ns=ex.notes.filter(n=>n.bar>=first&&n.bar<last),staffs={};let totalH=18;
   for(const c of clefs){let nn=ns.filter(n=>n.clef===c&&!n.rest),max=Math.max(0,...nn.map(n=>n.d-bottomIndex(c)-8)),min=Math.max(0,...nn.map(n=>bottomIndex(c)-n.d)),topPad=Math.max(38,max*6+40),botPad=Math.max(42,min*6+(fingers||labels?51:24));staffs[c]=totalH+topPad+48;totalH=staffs[c]+botPad}
   let w=left+(last-first)*barWidth+12,svg=`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${ex.key} ${ex.time} music, bars ${first+1} to ${last}" viewBox="0 0 ${w} ${totalH}" ${scroll?'width="'+w+'" height="'+totalH+'"':''} data-first="${first}" data-left="${left}" data-bar-width="${barWidth}" data-beats="${beats}"><rect width="100%" height="100%" fill="#faf8ef"/>`;
   for(const c of clefs){let bottom=staffs[c];for(let i=0;i<5;i++)svg+=line(9,bottom-i*12,w-10,bottom-i*12,'#5a6f76',.85);svg+=clefSvg(c,19,bottom)+keySig(c,ex.key,51,bottom);if(!single){svg+=text(left-17,bottom-27,ex.metre.num,23,ink,'font-weight="bold" text-anchor="middle"')+text(left-17,bottom-4,ex.metre.den,23,ink,'font-weight="bold" text-anchor="middle"')}}
   const top=staffs[clefs[0]]-48,bot=staffs[clefs.at(-1)];if(clefs.length===2)svg+=`<path d="M8 ${top}q-8 20 -1 ${(bot-top)/2}q-8 20 1 ${(bot-top)/2}" fill="none" stroke="${ink}" stroke-width="2"/>`;
   if(!single){for(let b=first;b<=last;b++){let x=left+(b-first)*barWidth;svg+=line(x,top,x,bot,ink,b===ex.bars?2:1.2);if(b<last)svg+=text(x+6,top-15,b+1,10,muted)}}
   const pos=beat=>single?left+102:left+(beat-first*beats)/beats*barWidth+16;
   for(const n of ns){const chord=ns.filter(c=>!c.rest&&c.clef===n.clef&&c.beat===n.beat),shift=chord.length>1?(chord.findIndex(c=>c.id===n.id)-(chord.length-1)/2)*13:0;svg+=noteGlyph(n,pos(n.beat),staffs[n.clef],{fingers,labels,status:marks[n.id],showAcc:single,fingerShift:shift})}
   for(const m of ex.markings||[])if(m.beat>=first*beats&&m.beat<last*beats)svg+=text(pos(m.beat),staffs[clefs[0]]+22,m.text,18,ink,'font-style="italic" font-family="serif"');
   svg+=`<rect class="playhead" x="${left}" y="${Math.max(5,top-11)}" width="22" height="${bot-top+20}" rx="6" fill="#e9c36a" opacity=".3" style="display:none" pointer-events="none"/></svg>`;out+=svg;
 }
 return out;
}
export function renderSingle(q,{labels=false}={}){const n={...writtenPitch(q.d,q.acc||0),clef:q.clef,id:'single',beat:0,dur:1,bar:0,rest:false};return renderNotation({key:'C',time:'4/4',metre:{num:4,den:4,beats:4},bars:1,notes:[n],markings:[],hands:q.clef==='bass'?'left':'right'},{single:true,scroll:true,labels})}
