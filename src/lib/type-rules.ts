import {types,multiplier} from './engine.ts';
export const ruleSets=['Gen IX','Gen VI–VIII','Gen II–V','Gen I','Gen VI inverse'] as const;
export type RuleSet=typeof ruleSets[number];
export const abilities=['None','Levitate','Flash Fire','Water Absorb','Volt Absorb','Motor Drive','Lightning Rod','Storm Drain','Sap Sipper','Well-Baked Body','Earth Eater','Dry Skin','Thick Fat','Heatproof','Filter','Solid Rock','Prism Armor'] as const;
export type Ability=typeof abilities[number];
export function allowedTypes(rule:RuleSet){if(!ruleSets.includes(rule))throw Error('Unknown rule set.');return types.filter(t=>rule==='Gen I'?!['Dark','Steel','Fairy'].includes(t):rule==='Gen II–V'?t!=='Fairy':true);}
const early:Record<string,number>={'Bug/Poison':2,'Poison/Bug':2,'Ghost/Psychic':0,'Ice/Fire':1};
export function typeFactor(attack:string,defenders:string[],rule:RuleSet='Gen IX'){
 const available=allowedTypes(rule);
 if(!available.includes(attack)||defenders.length<1||defenders.length>2||new Set(defenders).size!==defenders.length||defenders.some(d=>!available.includes(d)))throw Error('Choose distinct types available in this ruleset.');
 return defenders.reduce((total,d)=>{let m=multiplier(attack,[d]);if(rule==='Gen I'&&early[attack+'/'+d]!==undefined)m=early[attack+'/'+d];if(rule==='Gen II–V'&&d==='Steel'&&['Dark','Ghost'].includes(attack))m=.5;if(rule==='Gen VI inverse')m=m===2?.5:m===.5||m===0?2:1;return total*m;},1);
}
const immunities:Partial<Record<Ability,string>>={'Levitate':'Ground','Flash Fire':'Fire','Water Absorb':'Water','Volt Absorb':'Electric','Motor Drive':'Electric','Lightning Rod':'Electric','Storm Drain':'Water','Sap Sipper':'Grass','Well-Baked Body':'Fire','Earth Eater':'Ground','Dry Skin':'Water'};
export function defenseFactor(attack:string,defenders:string[],rule:RuleSet,tera='None',ability:Ability='None',ignoreAbility=false){
 // Validate original types even when replaced by Tera typing.
 typeFactor(attack,defenders,rule);
 if(!abilities.includes(ability))throw Error('Unknown ability.');
 if(rule!=='Gen IX'&&(tera!=='None'||ability!=='None'))throw Error('Tera and ability scenarios are supported only in Gen IX mode.');
 const effective=tera==='None'||tera==='Stellar'?defenders:[tera];
 const base=typeFactor(attack,effective,rule);
 if(ignoreAbility&&ability!=='Prism Armor')return base;
 if(immunities[ability]===attack)return 0;
 if(ability==='Dry Skin'&&attack==='Fire')return base*1.25;
 if((ability==='Thick Fat'&&['Fire','Ice'].includes(attack))||(ability==='Heatproof'&&attack==='Fire'))return base*.5;
 if(['Filter','Solid Rock','Prism Armor'].includes(ability)&&base>1)return base*.75;
 return base;
}
export function teamCoverage(team:string[][],rule:RuleSet){
 const available=allowedTypes(rule);if(!team.length||team.length>6)throw Error('Enter 1–6 team members.');
 team.forEach(t=>typeFactor(available[0],t,rule));
 return available.map(attack=>{const factors=team.map(d=>typeFactor(attack,d,rule));const best=Math.max(...team.flat().map(a=>typeFactor(a,[attack],rule)));return {type:attack,weak:factors.filter(x=>x>1).length,resist:factors.filter(x=>x>0&&x<1).length,immune:factors.filter(x=>x===0).length,neutral:factors.filter(x=>x===1).length,best};});
}
