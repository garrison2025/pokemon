import {natures} from './breeding.ts';
export const natureGames=['Ruby / Sapphire / FRLG','Emerald','Diamond / Pearl / Platinum','HeartGold / SoulSilver','Black / White','Black 2 / White 2 and later'] as const;
export const naturePairings=['Female + male','Female + Ditto','Male / genderless + Ditto'] as const;
export type NatureGame=typeof natureGames[number];
export type NaturePairing=typeof naturePairings[number];
type NatureParent={nature:string;stone:boolean};
// A is female in ordinary pairs, and the non-Ditto parent in Ditto pairs.
export function natureOdds(game:NatureGame,pair:NaturePairing,a:NatureParent,b:NatureParent,target:string,differentLanguages:boolean){
 if(!natureGames.includes(game)||!naturePairings.includes(pair)||![a.nature,b.nature,target].every(n=>natures.some(x=>x===n)))throw Error('Invalid nature rule inputs.');
 const i=natureGames.indexOf(game);
 const result=(forced:number,parents:NatureParent[])=>({forced,probability:forced*(parents.length?parents.filter(p=>p.nature===target).length/parents.length:0)+(1-forced)/25});
 if(i===0||(differentLanguages&&(i===2||i===3)))return result(0,[]);
 if(i===1||i===2){const eligible=pair==='Female + male'?a:b;return eligible.stone?result(.5,[eligible]):result(0,[]);}
 const stones=[a,b].filter(p=>p.stone);
 if(i<5&&stones.length===2)throw Error('Both Everstones in HGSS/BW: use a single holder; dual-holder behavior is not verified.');
 return stones.length?result(i===5?1:.5,stones):result(0,[]);
}
export const regionalForms=['Standard','Alolan','Galarian','Hisuian','Paldean'] as const;
export type RegionalForm=typeof regionalForms[number];
export type FormInput={native:RegionalForm;mother:RegionalForm|null;other:RegionalForm|null;stunfiskSwsh:boolean};
// Only qualifying same-line Everstone holders may be supplied. Native and valid offspring forms are user-confirmed.
export function regionalOffspring(x:FormInput){
 if(!regionalForms.includes(x.native)||[x.mother,x.other].some(f=>f!==null&&!regionalForms.includes(f)))throw Error('Invalid regional form.');
 if(x.stunfiskSwsh){
  if(x.native!=='Galarian'||!([x.mother,x.other].includes('Standard')&&[x.mother,x.other].includes('Galarian')))throw Error('Sword/Shield Stunfisk exception requires both standard and Galarian holders and native Galarian form.');
  return {form:'Standard' as RegionalForm,reason:'Sword/Shield Stunfisk exception'};
 }
 if(x.mother!==null)return {form:x.mother,reason:'Qualifying maternal Everstone holder'};
 if(x.other!==null)return {form:x.other,reason:'Qualifying other / non-Ditto Everstone holder'};
 return {form:x.native,reason:'Native offspring form'};
}
