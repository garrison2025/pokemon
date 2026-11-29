import type {Creature} from '../data/catalog';
import {types} from './engine.ts';
// Explicit form aliases checked against Showdown v0.11.11's Pokédex.
const showdownAliases:Record<string,string>={
 'rockruff-own-tempo':'Rockruff-Dusk','zygarde-10-power-construct':'Zygarde-10%','zygarde-50-power-construct':'Zygarde',
 'frillish-male':'Frillish','jellicent-male':'Jellicent','pyroar-male':'Pyroar',
 'minior-red-meteor':'Minior-Meteor','indeedee-male':'Indeedee','basculegion-male':'Basculegion','oinkologne-male':'Oinkologne',
 'maushold-family-of-four':'Maushold-Four','squawkabilly-green-plumage':'Squawkabilly',
 'raticate-totem-alola':'Raticate-Alola-Totem','marowak-totem':'Marowak-Alola-Totem',
 'mimikyu-totem-disguised':'Mimikyu-Totem','mimikyu-totem-busted':'Mimikyu-Busted-Totem',
 'darmanitan-galar-standard':'Darmanitan-Galar','indeedee-female':'Indeedee-F','basculegion-female':'Basculegion-F','oinkologne-female':'Oinkologne-F',
 'tauros-paldea-combat-breed':'Tauros-Paldea-Combat','tauros-paldea-blaze-breed':'Tauros-Paldea-Blaze','tauros-paldea-aqua-breed':'Tauros-Paldea-Aqua',
 'maushold-family-of-three':'Maushold','squawkabilly-blue-plumage':'Squawkabilly-Blue','squawkabilly-yellow-plumage':'Squawkabilly-Yellow','squawkabilly-white-plumage':'Squawkabilly-White',
 'meowstic-male-mega':'Meowstic-M-Mega','meowstic-female-mega':'Meowstic-F-Mega',
 ...Object.fromEntries(['original','hoenn','sinnoh','unova','kalos','alola','partner','world'].map(x=>['pikachu-'+x+'-cap','Pikachu-'+x[0].toUpperCase()+x.slice(1)]))
};
export function showdownSpecies(c:Creature){
 const identifier=c.identifier;
 if(!identifier)throw Error('Load real game data before exporting a roster.');
 if(Object.hasOwn(showdownAliases,identifier))return showdownAliases[identifier];
 if(/^(?:koraidon-|miraidon-|minior-(?!red-)[a-z]+-meteor$)/.test(identifier))throw Error('Exact Showdown form mapping unavailable for '+c.name+'. Choose a different form.');
 // Showdown normalizes identifiers and resolves known aliases itself.
 return c.identifier===c.name.toLowerCase()?c.name:identifier;
}
export function showdownRoster(team:Creature[],traits:(c:Creature)=>{shiny:boolean;sex:string;nature:string;ability:string}){
 if(!team.length||team.length>6||team.some(c=>!c.identifier))throw Error('Load real game data before exporting a species roster.');
 return team.map(c=>{
  const name=showdownSpecies(c);
  const t=traits(c);
  // Showdown encodes the event-only Zygarde forms by ability, not a separate name.
  const required:Record<string,string>={'zygarde-10-power-construct':'Power Construct','zygarde-50-power-construct':'Power Construct','rockruff-own-tempo':'Own Tempo'};
  const ability=required[c.identifier!]||t.ability;
  return [name+(['Male','Female'].includes(t.sex)?' ('+t.sex[0]+')':''),...(ability&&ability!=='Unknown'&&ability!=='Not recorded'?['Ability: '+ability]:[]),...(t.shiny?['Shiny: Yes']:[]),...(t.nature?[t.nature+' Nature']:[])].join('\n');
 }).join('\n\n');
}
// Compact bounded share payloads; never include history, storage or personal data.
export function sharePayload(value:unknown){const s=JSON.stringify(value);if(s.length>12000)throw Error('Selection is too large for a share link. Export CSV instead.');return s;}
export function readSharePayload(raw:string|null){if(!raw||raw.length>12000)throw Error('Invalid or oversized share link.');return JSON.parse(raw) as unknown;}
export function existingTypePairs(pool:Creature[],allowed:string[]){
 const set=new Map<string,string[]>();
 for(const c of pool){if(c.types.length!==2||!c.types.every(t=>allowed.includes(t)))continue;const pair=[...c.types].sort((a,b)=>types.indexOf(a)-types.indexOf(b));set.set(pair.join('/'),pair);}
 return [...set.values()];
}
export function guessFeedback(guess:Creature,target:Creature){
 const equal=(a:string,b:string)=>a===b?'Match':'Different';
 const shared=guess.types.filter(t=>target.types.includes(t));
 return [
 ['Generation',String(guess.generation),guess.generation===target.generation?'Match':guess.generation<target.generation?'Target later':'Target earlier'],
 ['Types',guess.types.join('/'),shared.length===target.types.length&&shared.length===guess.types.length?'Match':shared.length?'Partial match':'Different'],
 ['Stage',guess.stage,equal(guess.stage,target.stage)],
 ['Rarity',guess.rarity,equal(guess.rarity,target.rarity)],
 ['Base stat total',String(guess.stats.reduce((a,b)=>a+b,0)),guess.stats.reduce((a,b)=>a+b,0)===target.stats.reduce((a,b)=>a+b,0)?'Match':guess.stats.reduce((a,b)=>a+b,0)<target.stats.reduce((a,b)=>a+b,0)?'Target higher':'Target lower']
 ];
}
export function dailyProgress(raw:unknown,date:string,won:boolean){
 const p=raw&&typeof raw==='object'?raw as Record<string,unknown>:{};
 const clean:Record<string,boolean>={};for(const [k,v] of Object.entries(p))if(/^\d{4}-\d{2}-\d{2}$/.test(k)&&typeof v==='boolean')clean[k]=v;
 // A completed date is immutable: replay cannot inflate stats.
 if(!(date in clean))clean[date]=won;
 const dates=Object.keys(clean).sort().slice(-366),days=Object.fromEntries(dates.map(k=>[k,clean[k]]));
 let streak=0;let cursor=new Date(date+'T00:00:00Z');while(days[cursor.toISOString().slice(0,10)]===true){streak++;cursor.setUTCDate(cursor.getUTCDate()-1);}
 return {days,played:dates.length,wins:dates.filter(k=>days[k]).length,streak};
}

export function historicalBaseStat(c:Creature,stat:number,generation:number){
 if(!Number.isInteger(stat)||stat<0||stat>5||!Number.isInteger(generation)||generation<3||generation>9)throw Error('Invalid historical stat selection.');
 if(c.isDefault!==true)throw Error('Historical alternate-form availability is not verified; use Current or Manual.');
 if(generation<c.generation)throw Error('Species did not exist in that generation.');
 if(!Array.isArray(c.pastStats))throw Error('Reload the game catalog for historical stats.');
 const applicable=c.pastStats.filter(p=>p.stat===stat&&p.through>=generation).sort((a,b)=>a.through-b.through);
 return applicable[0]?.value??c.stats[stat];
}

// Cross-reference only: Showdown data/pokedex.ts Git blob 3a20a7b24bc3ccd6af51a063fd90041db2bfcb0d.
// Keep simulator-specific abilities out of original game data, simulations and legal export.
const simulatorReferences:Record<string,{name:string;abilities:string}>={
 'zygarde-mega':{name:'Zygarde-Mega',abilities:'Aura Break'},
 'heatran-mega':{name:'Heatran-Mega',abilities:'Flash Fire; Flame Body (hidden)'},
 'darkrai-mega':{name:'Darkrai-Mega',abilities:'Bad Dreams'},
 'magearna-mega':{name:'Magearna-Mega',abilities:'Soul-Heart'},
 'magearna-original-mega':{name:'Magearna-Original-Mega',abilities:'Soul-Heart'},
 'zeraora-mega':{name:'Zeraora-Mega',abilities:'Volt Absorb'},
 'tatsugiri-curly-mega':{name:'Tatsugiri-Curly-Mega',abilities:'Commander; Storm Drain (hidden)'},
 'tatsugiri-droopy-mega':{name:'Tatsugiri-Droopy-Mega',abilities:'Commander; Storm Drain (hidden)'},
 'tatsugiri-stretchy-mega':{name:'Tatsugiri-Stretchy-Mega',abilities:'Commander; Storm Drain (hidden)'}
};
export function simulatorAbilityReference(c:Creature){return !c.abilities?.length&&c.identifier?simulatorReferences[c.identifier]:undefined;}
