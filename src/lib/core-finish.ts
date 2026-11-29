import {natures,types,ivCandidates,type IVRule,type IVObservation} from './engine.ts';
export const typeRoots:Record<string,string[]>={Normal:['Mellow','Puff','Dandy'],Fire:['Ember','Cinder','Blaze'],Water:['Ripple','Tide','Foam'],Electric:['Volt','Spark','Zippy'],Grass:['Clover','Sprout','Fern'],Ice:['Frost','Flurry','Crystal'],Fighting:['Valor','Dash','Brawler'],Poison:['Venom','Briar','Murk'],Ground:['Dune','Clay','Terra'],Flying:['Breeze','Glide','Gust'],Psychic:['Muse','Aura','Dream'],Bug:['Midge','Silk','Buzz'],Rock:['Pebble','Flint','Crag'],Ghost:['Wisp','Shade','Echo'],Dragon:['Drake','Ridge','Rune'],Dark:['Dusk','Onyx','Noir'],Steel:['Alloy','Rivet','Chrome'],Fairy:['Twinkle','Charm','Fable']};
export const nicknameWordlistVersion='original-v2';
// Small explicit denylist, not a guarantee against all inappropriate combinations.
export function suitableNickname(name:string){return !/(fuck|shit|bitch|cunt|nazi|rape|slut|whore|dick|piss|asshole)/i.test(name);}
export type SimSpecies={id:number;genderRate?:number;ability:string;abilities?:{name:string;hidden:boolean}[]};
export function simulatedTraits(c:SimSpecies,options:{shiny:string;rate:number;sex:string;nature:string;ability:string},rng:()=>number){
 const shiny=options.shiny==='Force'||options.shiny==='Random'&&rng()<1/options.rate;
 const g=c.genderRate;
 const sex=options.sex&&options.sex!=='Any'&&options.sex!=='Random'?options.sex:options.sex==='Random'?(g===undefined?'Unknown':g===-1?'Genderless':rng()<g/8?'Female':'Male'):'';
 const nature=options.nature==='Random'?natures[Math.floor(rng()*natures.length)].name:options.nature==='Any'?'':options.nature;
 const pool=(c.abilities??[{name:c.ability,hidden:false}]).filter(a=>options.ability==='Any ability slot'||!a.hidden);
 const ability=options.ability==='Default'?c.ability:pool.length?pool[Math.floor(rng()*pool.length)].name:'Unknown';
 return {shiny,sex,nature,ability};
}
export const ivStatNames=['HP','Attack','Defense','Sp. Attack','Sp. Defense','Speed'];
export type TeamIVInput={bases:number[];observations:IVObservation[][];nature:string;rule:IVRule;fixedHp:boolean;characteristic:{stat:number;remainder:number}|null};
export function solveSixIV(x:TeamIVInput){
 if(x.bases.length!==6||x.observations.length!==6||x.observations.some(o=>!o.length))throw Error('Six base stats and six observations are required.');
 const c=x.characteristic;
 if(c&&(!Number.isInteger(c.stat)||c.stat<0||c.stat>5||!Number.isInteger(c.remainder)||c.remainder<0||c.remainder>4))throw Error('Invalid characteristic.');
 const choices=x.nature==='Unknown'?natures:natures.filter(n=>n.name===x.nature);
 if(!choices.length)throw Error('Unknown nature.');
 const out=Array.from({length:6},()=>new Set<number>());let matchedNatures=0;
 for(const n of choices){
  const sets=x.bases.map((b,i)=>ivCandidates(b,x.observations[i],i===0?1:n.up===ivStatNames[i]?1.1:n.down===ivStatNames[i]?.9:1,i===0,{rule:x.rule,fixedHp:i===0&&x.fixedHp}));
  if(sets.some(s=>!s.length))continue;
  // Characteristic denotes a highest IV; ties remain possible when the personality/encryption constant is unknown.
  if(c){const maxCandidates=sets[c.stat].filter(v=>v%5===c.remainder&&sets.every(s=>s.some(u=>u<=v)));if(!maxCandidates.length)continue;const max=Math.max(...maxCandidates);sets[c.stat]=maxCandidates;for(let i=0;i<6;i++)if(i!==c.stat)sets[i]=sets[i].filter(v=>v<=max);}
  matchedNatures++;sets.forEach((s,i)=>s.forEach(v=>out[i].add(v)));
 }
 return {candidates:out.map(s=>[...s].sort((a,b)=>a-b)),matchedNatures};
}
export type AdventureState={stage:number;energy:number;team:string[];score:number;log:string[];finished:boolean;won:boolean};
export const adventureStart=():AdventureState=>({stage:0,energy:4,team:[],score:0,log:[],finished:false,won:false});
export function advanceAdventure(state:AdventureState,pool:string[],choice:'Recruit'|'Explore'|'Rest',rng:()=>number):AdventureState{
 if(state.finished)throw Error('Journey ended. Start a new journey.');
 if(!pool.length)throw Error('Empty adventure pool.');
 const next={...state,team:[...state.team],log:[...state.log],stage:state.stage+1};let event='';
 if(choice==='Recruit'){const available=pool.filter(p=>!next.team.includes(p));if(available.length&&next.team.length<6){const pick=available[Math.floor(rng()*available.length)];next.team.push(pick);next.energy--;event='Recruited '+pick+' · −1 energy';}else event='No new companion available';}
 else if(choice==='Rest'){next.energy=Math.min(6,next.energy+2);event='Rested · +2 energy (max 6)';}
 else{const success=rng()<Math.min(.9,.45+.1*next.team.length);next.energy--;if(success){next.score+=2;event='Trail challenge cleared · +2 points';}else{next.energy--;event='Trail challenge missed · −2 energy';}}
 next.log.push('Stage '+next.stage+': '+event);next.finished=next.energy<=0||next.stage===6;next.won=next.finished&&next.energy>0&&next.team.length>=2&&next.score>=2;return next;
}
