// Exact standard IV inheritance distributions; historical groups model IVs only.
export const statNames=['HP','Attack','Defense','Sp. Atk','Sp. Def','Speed'] as const;
export const natures=['Hardy','Lonely','Brave','Adamant','Naughty','Bold','Docile','Relaxed','Impish','Lax','Timid','Hasty','Serious','Jolly','Naive','Modest','Mild','Quiet','Bashful','Rash','Calm','Gentle','Sassy','Careful','Quirky'] as const;
export type Parent={ivs:number[];nature:string;item:string};
export const ivGames=['Ruby / Sapphire / FRLG','Emerald / DPPt','HGSS / Gen V','Gen VI–IX'] as const;
export type IVGame=typeof ivGames[number];
export type Input={ivGame?:IVGame;a:Parent;b:Parent;targets:(number|null)[];nature:string;masuda:boolean;charm:boolean;eggs:number};
const isIV=(n:number)=>Number.isInteger(n)&&n>=0&&n<=31;
const itemNames=['None','Destiny Knot','Everstone',...statNames.map(s=>'Power '+s)];
function validate(x:Input){if(x.ivGame!==undefined&&!ivGames.includes(x.ivGame))throw Error('Unsupported IV inheritance rules.');if(x.ivGame&&x.ivGame!=='Gen VI–IX'&&[x.a,x.b].some(p=>p.item==='Destiny Knot'))throw Error('Destiny Knot does not affect IV inheritance before Gen VI. Select None.');if((x.ivGame==='Ruby / Sapphire / FRLG'||x.ivGame==='Emerald / DPPt')&&[x.a,x.b].some(p=>p.item.startsWith('Power ')))throw Error('Power items do not affect IV inheritance before HGSS. Select None.');for(const p of [x.a,x.b])if(p.ivs.length!==6||!p.ivs.every(isIV)||!natures.includes(p.nature as typeof natures[number])||!itemNames.includes(p.item))throw Error('Invalid parent values.');if(x.targets.length!==6||!x.targets.every(n=>n===null||isIV(n))||!x.targets.some(n=>n!==null))throw Error('Select at least one exact target IV.');if(x.nature!=='Any'&&!natures.includes(x.nature as typeof natures[number]))throw Error('Invalid desired nature.');if(!Number.isInteger(x.eggs)||x.eggs<1||x.eggs>1000000)throw Error('Egg count must be 1–1,000,000.');}
function popcount(n:number){let count=0;while(n){count+=n&1;n>>=1;}return count;}
export function breeding(x:Input){
 validate(x);const parents=[x.a,x.b],game=x.ivGame??'Gen VI–IX',inherit=parents.some(p=>p.item==='Destiny Knot')?5:3;
 const forced=parents.flatMap((p,parent)=>p.item.startsWith('Power ')?[{stat:statNames.indexOf(p.item.slice(6) as typeof statNames[number]),parent}]:[]);
 const scenarios=forced.length?forced:[null],dist=Array(7).fill(0) as number[],targetCount=x.targets.filter(v=>v!==null).length;
 const accumulate=(prob:number[],weight:number)=>{let d=[1];for(let i=0;i<6;i++){if(x.targets[i]===null)continue;const p=prob[i],next=Array(d.length+1).fill(0) as number[];for(const [j,w] of d.entries()){next[j]+=w*(1-p);next[j+1]+=w*p;}d=next;}for(const [j,w] of d.entries())dist[j]+=w*weight;};
 const inherited=(i:number)=> (Number(x.a.ivs[i]===x.targets[i])+Number(x.b.ivs[i]===x.targets[i]))/2;
 if(game==='Emerald / DPPt'){
  // Three successive draws; repeated stat overwrites an earlier value. Parent choices are independent.
  for(let a=0;a<6;a++)for(let b=1;b<6;b++)for(const c of [1,3,4,5]){
   const mask=(1<<a)|(1<<b)|(1<<c);
   accumulate(Array.from({length:6},(_,i)=>mask&(1<<i)?inherited(i):1/32),1/120);
  }
 }else for(const f of scenarios){
  const masks=Array.from({length:64},(_,i)=>i).filter(m=>popcount(m)===inherit&&(!f||!!(m&(1<<f.stat))));
  for(const mask of masks)accumulate(Array.from({length:6},(_,i)=>f&&f.stat===i?Number(parents[f.parent].ivs[i]===x.targets[i]):mask&(1<<i)?inherited(i):1/32),1/(scenarios.length*masks.length));
 }
 const iv=dist[targetCount],stones=parents.filter(p=>p.item==='Everstone'),nature=x.nature==='Any'?1:stones.length?stones.filter(p=>p.nature===x.nature).length/stones.length:1/25;
 // VIII/IX egg reroll behavior: skip base roll when any bonus applies.
 const rolls=x.masuda?(x.charm?8:6):x.charm?2:1,shiny=-Math.expm1(rolls*Math.log1p(-1/4096));
 return {iv,ivGame:game,inheritLabel:game==='Emerald / DPPt'?'1–3 inherited stats (overwrites possible)':inherit+' inherited stats',dist:dist.slice(0,targetCount+1),targetCount,nature,rolls,shiny,inherit,ivBatch:atLeastOne(iv,x.eggs),shinyBatch:atLeastOne(shiny,x.eggs),ivExpected:iv?1/iv:null,shinyExpected:1/shiny};
}
export function atLeastOne(p:number,n:number){return p===0?0:p===1?1:-Math.expm1(n*Math.log1p(-p));}
