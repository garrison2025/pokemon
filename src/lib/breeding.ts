// Independent analytical probability model for standard SwSh/SV egg inheritance.
export const statNames=['HP','Attack','Defense','Sp. Atk','Sp. Def','Speed'] as const;
export const natures=['Hardy','Lonely','Brave','Adamant','Naughty','Bold','Docile','Relaxed','Impish','Lax','Timid','Hasty','Serious','Jolly','Naive','Modest','Mild','Quiet','Bashful','Rash','Calm','Gentle','Sassy','Careful','Quirky'] as const;
export type Parent={ivs:number[];nature:string;item:string};
export type Input={a:Parent;b:Parent;targets:(number|null)[];nature:string;masuda:boolean;charm:boolean;eggs:number};
const isIV=(n:number)=>Number.isInteger(n)&&n>=0&&n<=31;
const itemNames=['None','Destiny Knot','Everstone',...statNames.map(s=>'Power '+s)];
function validate(x:Input){for(const p of [x.a,x.b])if(p.ivs.length!==6||!p.ivs.every(isIV)||!natures.includes(p.nature as typeof natures[number])||!itemNames.includes(p.item))throw Error('Invalid parent values.');if(x.targets.length!==6||!x.targets.every(n=>n===null||isIV(n))||!x.targets.some(n=>n!==null))throw Error('Select at least one exact target IV.');if(x.nature!=='Any'&&!natures.includes(x.nature as typeof natures[number]))throw Error('Invalid desired nature.');if(!Number.isInteger(x.eggs)||x.eggs<1||x.eggs>1000000)throw Error('Egg count must be 1–1,000,000.');}
function popcount(n:number){let count=0;while(n){count+=n&1;n>>=1;}return count;}
export function breeding(x:Input){
 validate(x);const parents=[x.a,x.b],inherit=parents.some(p=>p.item==='Destiny Knot')?5:3;
 const forced=parents.flatMap((p,parent)=>p.item.startsWith('Power ')?[{stat:statNames.indexOf(p.item.slice(6) as typeof statNames[number]),parent}]:[]);
 const scenarios=forced.length?forced:[null],dist=Array(7).fill(0) as number[],targetCount=x.targets.filter(v=>v!==null).length;
 for(const f of scenarios){const masks=Array.from({length:64},(_,i)=>i).filter(m=>popcount(m)===inherit&&(!f||!!(m&(1<<f.stat))));for(const mask of masks){let d=[1];for(let i=0;i<6;i++){const target=x.targets[i];if(target===null)continue;let p=1/32;if(f&&f.stat===i)p=Number(parents[f.parent].ivs[i]===target);else if(mask&(1<<i))p=(Number(x.a.ivs[i]===target)+Number(x.b.ivs[i]===target))/2;const next=Array(d.length+1).fill(0) as number[];for(const [j,w] of d.entries()){next[j]+=w*(1-p);next[j+1]+=w*p;}d=next;}for(const [j,w] of d.entries())dist[j]+=w/(scenarios.length*masks.length);}}
 const iv=dist[targetCount],stones=parents.filter(p=>p.item==='Everstone'),nature=x.nature==='Any'?1:stones.length?stones.filter(p=>p.nature===x.nature).length/stones.length:1/25;
 // VIII/IX egg reroll behavior: skip base roll when any bonus applies.
 const rolls=x.masuda?(x.charm?8:6):x.charm?2:1,shiny=-Math.expm1(rolls*Math.log1p(-1/4096));
 return {iv,dist:dist.slice(0,targetCount+1),targetCount,nature,rolls,shiny,inherit,ivBatch:atLeastOne(iv,x.eggs),shinyBatch:atLeastOne(shiny,x.eggs),ivExpected:iv?1/iv:null,shinyExpected:1/shiny};
}
export function atLeastOne(p:number,n:number){return p===0?0:p===1?1:-Math.expm1(n*Math.log1p(-p));}
