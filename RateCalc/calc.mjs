export const VERSION='1.0.0';
export const CALENDAR={day:365,week:52,month:12,year:1};
export const PERIODS={day:'day',week:'week',month:'month',year:'year',hour:'working hour',workday:'working day'};
export const TAX_YEAR='2026/27';
export const money=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(n);
export const number=v=>{const n=Number(v);return Number.isFinite(n)&&n>=0?Math.min(n,1e12):0};
export function factors(schedule={}){const weeks=number(schedule.weeks??52),days=number(schedule.days??5),hours=number(schedule.hours??37.5);return {...CALENDAR,workday:weeks*days,hour:weeks*hours}}
export function annual(amount,period,quantity=1,schedule){return number(amount)*number(quantity)*(factors(schedule)[period]||0)}
export function total(rows,schedule){return rows.reduce((s,r)=>s+annual(r.amount,r.period,r.quantity??1,schedule),0)}
export function per(value,period,schedule){const f=factors(schedule)[period];return f>0?value/f:NaN}
export function tax(gross,region='rest',includeNI=true){
 const g=number(gross), allowance=Math.max(0,12570-Math.max(0,g-100000)/2), taxable=Math.max(0,g-allowance);
 const bands=region==='scotland'?[[3967,.19],[16956,.20],[31092,.21],[62430,.42],[125140,.45],[Infinity,.48]]:[[37700,.20],[125140,.40],[Infinity,.45]];
 let incomeTax=0,prev=0;
 for(const [end,rate] of bands){incomeTax+=Math.max(0,Math.min(taxable,end)-prev)*rate;prev=end;}
 const ni=includeNI?(Math.max(0,Math.min(g,50270)-12570)*.08+Math.max(0,g-50270)*.02):0;
 return {gross:g,allowance,incomeTax,ni,net:g-incomeTax-ni};
}
export function grossForNet(target,region='rest',includeNI=true){
 const t=number(target);let lo=t,hi=Math.max(1,t*3+100000);
 for(let i=0;i<80;i++){const mid=(lo+hi)/2;if(tax(mid,region,includeNI).net<t)lo=mid;else hi=mid;}
 return tax(hi,region,includeNI);
}
export function compare(a,b){return {difference:Math.abs(a-b),cheaper:a===b?null:a<b?'A':'B',percent:Math.max(a,b)>0?Math.abs(a-b)/Math.max(a,b)*100:0}}
