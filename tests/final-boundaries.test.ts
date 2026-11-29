import test from 'node:test';
import assert from 'node:assert/strict';
import {simulatedTraits,suitableNickname,solveSixIV,adventureStart,advanceAdventure} from '../src/lib/core-finish.ts';
import {startRanking,decide,validRanking,rankedRows} from '../src/lib/favorite-ranking.ts';
import {eggGroupsForGeneration,breedingOutcomes} from '../src/lib/breeding-outcomes.ts';
import {defenseFactor,typeFactor,teamCoverage,allowedTypes,type RuleSet,type Ability} from '../src/lib/type-rules.ts';
import {goCP,solveGo,cpmValues} from '../src/lib/go-engine.ts';
test('trait simulation and invalid input boundaries',()=>{
 const c={id:1,ability:'Base'},o={shiny:'Off',rate:4096,sex:'Any',nature:'Any',ability:'Default'};
 assert.deepEqual(simulatedTraits(c,o,()=>0),{shiny:false,sex:'',nature:'',ability:'Base'});
 assert.equal(simulatedTraits(c,{...o,sex:'Random'},()=>.9).sex,'Unknown');
 assert.equal(simulatedTraits({...c,genderRate:0},{...o,sex:'Random'},()=>0).sex,'Male');
 assert.equal(simulatedTraits({...c,genderRate:8},{...o,sex:'Female',nature:'Bold'},()=>0).nature,'Bold');
 assert.equal(simulatedTraits({...c,abilities:[]},{...o,ability:'Normal ability slots'},()=>0).ability,'Unknown');
 assert.equal(simulatedTraits(c,{...o,shiny:'Random'},()=>.9).shiny,false);
 assert.equal(simulatedTraits(c,{...o,ability:'Normal ability slots'},()=>0).ability,'Base');
 assert.equal(suitableNickname('shit'),false);
 assert.throws(()=>advanceAdventure(adventureStart(),[],'Recruit',()=>0));
 const s=advanceAdventure(adventureStart(),['a'],'Recruit',()=>0);
 assert.match(advanceAdventure(s,['a'],'Recruit',()=>0).log.at(-1)!,/No new companion/);
});
test('six-stat input validation, no solution and fixed HP',()=>{
 const input={bases:Array(6).fill(100),observations:Array.from({length:6},(_,i)=>[{level:100,stat:i===0?341:236,ev:0}]),nature:'Hardy',rule:'Gen VI–IX' as const,fixedHp:false,characteristic:null};
 assert.throws(()=>solveSixIV({...input,bases:[100]}));
 assert.throws(()=>solveSixIV({...input,observations:[[]]}));
 assert.throws(()=>solveSixIV({...input,characteristic:{stat:6,remainder:1}}));
 assert.throws(()=>solveSixIV({...input,characteristic:{stat:1,remainder:5}}));
 assert.throws(()=>solveSixIV({...input,nature:'Invalid'}));
 const bad=input.observations.map((x,i)=>i===3?[{level:100,stat:9999,ev:0}]:x);
 assert.equal(solveSixIV({...input,observations:bad}).matchedNatures,0);
 const hp=input.observations.map((x,i)=>i===0?[{level:100,stat:1,ev:0}]:x);
 assert.equal(solveSixIV({...input,observations:hp,fixedHp:true}).candidates[0].length,32);
});
test('ranking state rejects corrupted persistence and finished decision is stable',()=>{
 const allowed=new Set([1,2,3]),s=startRanking([1,2,3]);
 assert.throws(()=>startRanking([]));assert.throws(()=>startRanking([1,1]));
 for(const x of [null,1,{...s,groups:[]},{...s,groups:[[]]},{...s,pending:null},{...s,skipped:null},{...s,lo:.5},{...s,hi:1.5},{...s,lo:-1},{...s,hi:99},{...s,lo:1},{...s,decisions:-1},{...s,decisions:.5},{...s,pending:[1,2]},{...s,pending:[4]}])assert.equal(validRanking(x,allowed),false);
 assert.equal(validRanking(s,allowed),true);
 const complete=decide(startRanking([1]),'left');assert.equal(complete.pending.length,0);assert.deepEqual(rankedRows(complete,0),[]);
});
test('historical egg groups and unavailable or unknown parent records',()=>{
 const a={id:1,speciesId:1,name:'a',isDefault:true,eggGroups:['Monster'],generation:1},b={...a,id:2,speciesId:2,name:'b'};
 assert.throws(()=>eggGroupsForGeneration(a,1));assert.throws(()=>eggGroupsForGeneration(a,2.5));
 assert.throws(()=>eggGroupsForGeneration(a,10));assert.deepEqual(eggGroupsForGeneration({...a,eggGroups:undefined},2),[]);
 assert.match(breedingOutcomes({...a,generation:8},b,'Female','Male',[a,b],7,['None','None']).status,/Unavailable/);
 assert.match(breedingOutcomes(a,{...b,eggGroups:['Flying']},'Female','Male',[a,b],8,['None','None']).status,/Incompatible/);
});
test('type rules validate unsupported and boundary scenarios',()=>{
 assert.throws(()=>allowedTypes('unknown' as RuleSet));
 assert.throws(()=>typeFactor('Fire',[]));assert.throws(()=>typeFactor('Fire',['Fire','Fire']));assert.throws(()=>typeFactor('Fairy',['Normal'],'Gen I'));
 assert.throws(()=>defenseFactor('Fire',['Grass'],'Gen IX','None','unknown' as Ability));
 assert.throws(()=>defenseFactor('Fire',['Grass'],'Gen II–V','Fire'));
 assert.equal(defenseFactor('Fire',['Grass'],'Gen IX','Stellar','Heatproof'),1);
 assert.equal(defenseFactor('Ground',['Normal'],'Gen IX','None','Levitate',true),1);
 assert.equal(defenseFactor('Fire',['Grass'],'Gen IX','None','Prism Armor',true),1.5);
 assert.throws(()=>teamCoverage([],'Gen IX'));assert.throws(()=>teamCoverage(Array(7).fill(['Normal']),'Gen IX'));
});
test('GO HP and invalid constraints, exact fixed candidate',()=>{
 const before=[118,111,128] as const,after=[151,143,155] as const,ivs=[15,15,15] as const,m=cpmValues[38];
 const input={before,after,currentCP:goCP(before,ivs,m),hp:Math.floor(143*m),level:20,ivs};
 assert.equal(solveGo(input)?.count,1);assert.equal(solveGo({...input,hp:9999}),null);
 assert.throws(()=>solveGo({...input,hp:9}));assert.throws(()=>solveGo({...input,currentCP:9}));assert.throws(()=>solveGo({...input,before:[0,111,128]}));assert.throws(()=>solveGo({...input,level:52}));assert.throws(()=>solveGo({...input,ivs:[0,0]}));
});
