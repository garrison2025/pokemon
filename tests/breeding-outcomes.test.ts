import test from 'node:test';
import assert from 'node:assert/strict';
import {breedingOutcomes} from '../src/lib/breeding-outcomes.ts';
const species=(id:number,eggs:string[],generation=1,evolvesFrom?:number)=>({id,speciesId:id,name:'Species '+id,eggGroups:eggs,isDefault:true,generation,evolvesFrom});
const ditto=species(132,['Ditto']);
test('all nine incense families: before introduction, without incense, with incense, Gen IX',()=>{
 const rules=[[298,183,'Sea Incense',3],[360,202,'Lax Incense',3],[406,315,'Rose Incense',4],[433,358,'Pure Incense',4],[438,185,'Rock Incense',4],[439,122,'Odd Incense',4],[440,113,'Luck Incense',4],[458,226,'Wave Incense',4],[446,143,'Full Incense',4]] as const;
 for(const [baby,adult,item,since] of rules){
  const child=species(baby,['Undiscovered'],since),parent=species(adult,['Field'],2,baby),all=[child,parent,ditto];
  assert.deepEqual(breedingOutcomes(parent,ditto,'Female','Genderless',all,since-1,['None','None']).ids,[adult]);
  assert.deepEqual(breedingOutcomes(parent,ditto,'Female','Genderless',all,8,['None','None']).ids,[adult]);
  assert.deepEqual(breedingOutcomes(parent,ditto,'Female','Genderless',all,8,['None',item]).ids,[baby]);
  assert.deepEqual(breedingOutcomes(parent,ditto,'Female','Genderless',all,9,['None','None']).ids,[baby]);
 }
});
test('counterpart species have historical male-with-Ditto exceptions',()=>{
 const female=species(29,['Monster']),male=species(32,['Monster']),nidoking=species(34,['Monster'],1,32),volbeat=species(313,['Bug'],3),illumise=species(314,['Bug'],3),all=[female,male,nidoking,volbeat,illumise,ditto];
 const run=(p:typeof male,sex:string,gen:number)=>breedingOutcomes(p,ditto,sex,'Genderless',all,gen,['None','None']).ids;
 assert.deepEqual(run(female,'Female',2),[29,32]);
 assert.deepEqual(run(nidoking,'Male',4),[32]);
 assert.deepEqual(run(nidoking,'Male',5),[29,32]);
 assert.deepEqual(run(volbeat,'Male',4),[313]);
 assert.deepEqual(run(volbeat,'Male',5),[313,314]);
 assert.deepEqual(run(illumise,'Female',3),[313,314]);
});
test('Manaphy and Phione produce Phione with Ditto; Nidorina and Nidoqueen cannot breed',()=>{
 const phione=species(489,['Water 1','Fairy'],4),manaphy=species(490,['Water 1','Fairy'],4),nidorina=species(30,['Undiscovered'],1,29),nidoqueen=species(31,['Undiscovered'],1,30);
 for(const parent of [phione,manaphy])assert.deepEqual(breedingOutcomes(parent,ditto,'Genderless','Genderless',[parent,ditto,phione],8,['None','None']).ids,[489]);
 for(const parent of [nidorina,nidoqueen])assert.match(breedingOutcomes(parent,ditto,'Female','Genderless',[parent,ditto],8,['None','None']).status,/Incompatible/);
});
test('ordinary lineage, invalid generations, unavailable species and two Ditto',()=>{
 const child=species(1,['Monster','Grass']),parent=species(3,['Monster','Grass'],1,1),future=species(1000,['Field'],9);
 assert.deepEqual(breedingOutcomes(parent,ditto,'Male','Genderless',[child,parent,ditto],8,['None','None']).ids,[1]);
 assert.match(breedingOutcomes(future,ditto,'Female','Genderless',[future,ditto],8,['None','None']).status,/Unavailable/);
 assert.match(breedingOutcomes(ditto,ditto,'Genderless','Genderless',[ditto],8,['None','None']).status,/Incompatible/);
 assert.throws(()=>breedingOutcomes(parent,ditto,'Male','Genderless',[parent,ditto],1,['None','None']));
});
