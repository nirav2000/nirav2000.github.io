export const mechanisms=[["Belief and earnings","Are genuine improvements extrapolated too far?","Valuation relative to earnings, expected profitability, investment, evidence of contemporary optimism","A real productivity increase can justify higher valuations."],["Credit and collateral","Does credit amplify asset prices and expand spending?","Private bank credit/GDP change, mortgage lending/GDP, real house-price growth","Credit may follow rising demand rather than cause it."],["Funding and forced selling","Does a liquidity need turn a price reversal into forced liquidation?","Margin debt, refinancing maturity, wholesale funding, funding spreads, bank capital","A sharp equity fall can occur without borrower distress."],["Cash-flow disappointment","Do realised earnings and income fail to cover commitments?","Earnings, interest coverage, disposable income, debt service, defaults","Prices may fall because required returns rise, not because earnings fall."],["Monetary policy conflict","Does a policy response to inflation or exchange rates expose other weaknesses?","Short rates, inflation, exchange regime, repricing share, mortgage payments","Rates often respond to underlying growth; association is not proof of causation."],["Contagion","Does impairment of intermediaries restrict lending and demand?","Bank capital, loan losses, private credit, consumption and real GDP per capita","External shocks can cause output losses without preceding financial bubbles."],["Recovery","What prevents recovery after the initial shock?","Output, employment, investment, credit, insolvencies and price recovery","Market recovery and household recovery have different clocks."]];
export const casePlans={"1929":["Margin borrowing, banking panics and debt-deflation","Compare equity and credit increases before 1929 with bank-crisis dates, money and real output afterwards.","Separate the 1929 equity fall from banking panics in subsequent years; test the gold-standard and policy channels."],"1987":["Market liquidity and feedback selling","Compare the annual equity fall/return with bank credit and subsequent real output; add daily data to capture the crash itself.","Portfolio insurance and market liquidity may explain the abrupt price reversal better than an aggregate debt boom. Annual returns cannot resolve October's intrayear fall."],"lawson":["Domestic credit, housing and inflation policy","Compare UK mortgage/credit growth, real housing prices, short rates and output around 1988–93.","Distinguish financial liberalisation, global policy spillovers, domestic demand and later ERM constraints."],"japan":["Property collateral and bank impairment","Compare house/equity prices, private credit, bank crisis dates, investment and output around 1989–2000.","Test both monetary tightening and delayed bank balance-sheet repair; annual house index is not a land-only index."],"dotcom":["Belief in technology and earnings disappointment","Compare equity capital gains, bank credit and subsequent GDP/consumption around 2000.","Distinguish sector-specific technology valuation from aggregate equity, investment and other shocks."],"gfc":["Housing leverage and intermediary funding","Compare mortgage and private credit growth, house prices, crisis dates and GDP around 2007–12.","Test underwriting, securitisation, bank/wholesale funding and policy response separately."],"soft94":["Policy tightening without an immediate recession","Measure whether a tightening episode meets any of the defined asset/credit boom thresholds.","A negative control; do not assume successful policy is the only reason recession was avoided."],"covid":["Exogenous shock","Compare pre-2020 credit and price changes against the abrupt output contraction.","No preceding bubble is necessary; annual series mask timing and unusual policy response."]};
const required=["gdp","tloans","rgdpbarro","hpnom","cpi","eq_capgain","crisisjst","stir"];
export function loadPanel(p){
 if(p?.schema!==1||p.dataset!=="JST R6"||!Array.isArray(p.columns)||p.columns[0]!=="country"||p.columns[1]!=="year"||new Set(p.columns).size!==p.columns.length||!Array.isArray(p.rows)||p.rows.length>10000||!required.every(x=>p.columns.includes(x))||!p.fields||!p.coverage||!Array.isArray(p.attribution))throw Error("Unexpected JST panel schema");
 const map=new Map();
 for(const row of p.rows){if(!Array.isArray(row)||row.length!==p.columns.length||!/^[A-Z]{3}$/.test(row[0])||!Number.isInteger(row[1])||row[1]<1870||row[1]>2100||row.slice(2).some(x=>x!==null&&!Number.isFinite(x)))throw Error("Invalid panel row");const k=row[0]+":"+row[1];if(map.has(k))throw Error("Duplicate panel row");map.set(k,row)}
 return {meta:p,map,get:(c,y,k)=>{const i=p.columns.indexOf(k);return i<2?null:map.get(c+":"+y)?.[i]??null},countries:[...new Set(p.rows.map(r=>r[0]))].sort(),first:Math.min(...p.rows.map(r=>r[1])),last:Math.max(...p.rows.map(r=>r[1]))}
}
const positive=x=>Number.isFinite(x)&&x>0;
export function value(p,c,y,k){
 const get=x=>p.get(c,y,x);
 if(k==="credit_gdp"||k==="mortgage_gdp"){const a=get(k==="credit_gdp"?"tloans":"tmort"),b=get("gdp");return Number.isFinite(a)&&positive(b)?a/b*100:null}
 if(k==="real_house"){const h=get("hpnom"),cpi=get("cpi");return positive(h)&&positive(cpi)?h/cpi*100:null}
 if(k==="real_equity_gain"||k==="real_equity_return"){const gain=get(k==="real_equity_gain"?"eq_capgain":"eq_tr"),price=get("cpi"),prior=p.get(c,y-1,"cpi");return Number.isFinite(gain)&&gain>=-1&&positive(price)&&positive(prior)?((1+gain)*prior/price-1)*100:null}
 return get(k)
}
export const derivedFields={credit_gdp:{label:"Private bank credit / GDP",unit:"%"},mortgage_gdp:{label:"Mortgage credit / GDP",unit:"%"},real_house:{label:"Real house price",unit:"index, ratio of source indices × 100"},real_equity_gain:{label:"Real annual equity capital gain",unit:"%"},real_equity_return:{label:"Real annual equity total return",unit:"%"}};
function finite(xs){return xs.every(Number.isFinite)}
function range(a,b){return Array.from({length:b-a+1},(_,i)=>a+i)}
function assetRise(p,c,y,asset,n=3){
 if(asset==="housing"){const seq=range(y-n,y).map(t=>value(p,c,t,"real_house"));return seq.every(positive)?(seq.at(-1)/seq[0]-1)*100:null}
 const rs=range(y-n+1,y).map(t=>value(p,c,t,"real_equity_gain"));
 if(!finite(rs))return null;
 return (rs.reduce((a,r)=>a*(1+r/100),1)-1)*100;
}
export function episode(p,c,y,asset="housing",h=3){
 const seq=range(y,y+h),prev=range(y-3,y);
 const credit=prev.map(t=>value(p,c,t,"credit_gdp")),gdp=seq.map(t=>p.get(c,t,"rgdpbarro")),crisis=seq.map(t=>p.get(c,t,"crisisjst")),rates=prev.map(t=>p.get(c,t,"stir"));
 const rise=assetRise(p,c,y,asset),creditDelta=finite(credit)?credit.at(-1)-credit[0]:null;
 if(rise===null||creditDelta===null||!gdp.every(positive)||!crisis.every(x=>x===0||x===1)||crisis[0]!==0)return null;
 let peak=gdp[0],dd=0;for(const x of gdp){peak=Math.max(peak,x);dd=Math.min(dd,(x/peak-1)*100)}
 return {country:c,year:y,assetRise:rise,creditDelta,rateDelta:finite(rates)?rates.at(-1)-rates[0]:null,crisis:crisis.slice(1).includes(1)?1:0,outputGrowth:(gdp.at(-1)/gdp[0]-1)*100,outputDrawdown:dd}
}
export function groups(p,{asset="housing",rise=30,credit=10,first=1873,last=p.last-3,country="all",stride=1}={}){
 if(!["housing","equity"].includes(asset)||!Number.isFinite(rise)||!Number.isFinite(credit)||![first,last,stride].every(Number.isInteger)||stride<1||first>last||last-first>250)throw Error("Invalid sample settings");
 const out=Array.from({length:4},(_,i)=>({id:i,boom:i>=2,credit:i%2===1,n:0,crises:0,outputGrowth:null,outputDrawdown:null,examples:[],countries:0}));
 let eligible=0,missing=0;const cs=country==="all"?p.countries:[country];
 for(const c of cs)for(let y=first;y<=last;y+=stride){const e=episode(p,c,y,asset);if(!e){missing++;continue}eligible++;const id=(e.assetRise>=rise?2:0)+(e.creditDelta>=credit?1:0);out[id].examples.push(e)}
 for(const g of out){const e=g.examples;g.n=e.length;g.countries=new Set(e.map(x=>x.country)).size;g.crises=e.reduce((a,x)=>a+x.crisis,0);const mean=k=>e.length?e.reduce((a,x)=>a+x[k],0)/e.length:null;g.outputGrowth=mean("outputGrowth");g.outputDrawdown=mean("outputDrawdown")}
 return {groups:out,eligible,missing}
}
export function trajectory(p,c,y,k,before=5,after=7){
 const base=value(p,c,y,k),rows=[];
 for(let t=y-before;t<=y+after;t++){const v=value(p,c,t,k);if(Number.isFinite(v))rows.push({relative:t-y,year:t,value:v,index:positive(base)&&positive(v)?v/base*100:null})}
 return rows;
}
