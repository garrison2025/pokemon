import {compatibility} from './engine.ts';
import {offspringCandidate,type Species} from './finalization.ts';
export type ParentSpecies=Species & {generation?:number};
const incenseRules=[
 {baby:298,adult:183,item:'Sea Incense',since:3},
 {baby:360,adult:202,item:'Lax Incense',since:3},
 {baby:406,adult:315,item:'Rose Incense',since:4},
 {baby:433,adult:358,item:'Pure Incense',since:4},
 {baby:438,adult:185,item:'Rock Incense',since:4},
 {baby:439,adult:122,item:'Odd Incense',since:4},
 {baby:440,adult:113,item:'Luck Incense',since:4},
 {baby:458,adult:226,item:'Wave Incense',since:4},
 {baby:446,adult:143,item:'Full Incense',since:4}
] as const;
export const incenseItems=['None',...incenseRules.map(r=>r.item)];
const sid=(x:ParentSpecies)=>x.speciesId??x.id;
// Documented Gen VIII additions. Keep the existing pinned catalog unchanged.
// https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_by_breeding_attributes#Changes
const historicalGroups:Record<number,string>={280:'Amorphous',281:'Amorphous',282:'Amorphous',475:'Amorphous',328:'Bug',329:'Bug',330:'Bug',701:'Human-Like',712:'Monster',713:'Monster',714:'Flying',715:'Flying'};
export function eggGroupsForGeneration(parent:ParentSpecies,gen:number):string[]{
 if(!Number.isInteger(gen)||gen<2||gen>9)throw Error('Invalid breeding generation.');
 const old=historicalGroups[sid(parent)];
 return gen<8&&old?[old]:[...(parent.eggGroups??[])];
}
export function breedingOutcomes(a:ParentSpecies,b:ParentSpecies,sa:string,sb:string,all:ParentSpecies[],gen:number,items:string[]){
 if(!Number.isInteger(gen)||gen<2||gen>9||items.length!==2||items.some(i=>!incenseItems.includes(i)))throw Error('Invalid breeding rule inputs.');
 const result=(status:string,ids:number[]=[],reason='')=>({status,ids,reason});
 if([a,b].some(x=>x.generation!==undefined&&x.generation>gen))return result('Unavailable: species introduced after selected generation');
 if([a,b].some(x=>[30,31].includes(sid(x))))return result('Incompatible: Nidorina and Nidoqueen cannot breed');
 const da=sid(a)===132,db=sid(b)===132;
 if((da&&!db&&[489,490].includes(sid(b)))||(db&&!da&&[489,490].includes(sid(a)))){
  return gen>=4?result('Potentially compatible: special Ditto pairing',[489],'Manaphy or Phione with Ditto produces Phione.'):result('Unavailable before Gen IV');
 }
 const status=compatibility(eggGroupsForGeneration(a,gen),eggGroupsForGeneration(b,gen),sa,sb);
 if(!status.startsWith('Potentially compatible'))return result(status);
 const root=offspringCandidate(a,b,sa,sb,all);
 if(!root)return result(status,[],'Lineage data or parent sex is incomplete.');
 const id=sid(root);
 if(id===29||id===32&&(gen>=5&&(da||db)))return result(status,[29,32],'Equal species chances in this pairing.');
 if(id===314||id===313&&(gen>=5&&(da||db)))return result(status,[313,314],'Equal species chances in this pairing.');
 const incense=incenseRules.find(r=>r.baby===id);
 if(incense){
  if(gen<incense.since)return result(status,[incense.adult],'Baby species not introduced in selected generation.');
  if(gen<9&&!items.includes(incense.item))return result(status,[incense.adult],'Without '+incense.item+', this pairing produces the older species.');
  return result(status,[incense.baby],gen===9?'Gen IX no longer requires incense.':'Required incense is held.');
 }
 // Later-added pre-evolutions outside incense rules require their own historical data.
 const candidate=all.find(x=>x.isDefault&&sid(x)===id);
 if(candidate?.generation!==undefined&&candidate.generation>gen)return result(status,[],'Historical lineage needs verification for this generation.');
 return result(status,[id],'Typical maternal or non-Ditto lineage; species-level only.');
}
