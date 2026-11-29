import test from 'node:test';
import assert from 'node:assert/strict';
import {simulatedTraits,typeRoots,suitableNickname,solveSixIV,adventureStart,advanceAdventure} from '../src/lib/core-finish.ts';
import {names,seeded,types,statValue} from '../src/lib/engine.ts';
test('simulation respects source sex and ability slots, force versus random and replay',()=>{
 const base={id:1,genderRate:8,ability:'A',abilities:[{name:'A',hidden:false},{name:'B',hidden:true}]};
 const o={shiny:'Random',rate:4096,sex:'Random',nature:'Random',ability:'Normal ability slots'};
 const x=simulatedTraits(base,o,()=>0);assert.equal(x.shiny,true);assert.equal(x.sex,'Female');assert.equal(x.ability,'A');
 const y=simulatedTraits({...base,genderRate:-1},{...o,shiny:'Force',ability:'Any ability slot'},()=>.99);assert.equal(y.shiny,true);assert.equal(y.sex,'Genderless');assert.equal(y.ability,'B');
 assert.deepEqual(simulatedTraits(base,o,seeded('x')),simulatedTraits(base,o,seeded('x')));
});
test('18 original type roots, safe unique bounded deterministic names',()=>{
 assert.deepEqual(Object.keys(typeRoots).sort(),[...types].sort());
 for(const t of types){const x=names('Cute',12,2,20,seeded(t),typeRoots[t]);assert.equal(new Set(x).size,12);assert.ok(x.every(v=>suitableNickname(v)&&v.length>=2&&v.length<=20));assert.deepEqual(x,names('Cute',12,2,20,seeded(t),typeRoots[t]));}
});
const base={bases:Array(6).fill(100),observations:Array.from({length:6},(_,i)=>[{level:100,stat:i===0?341:236,ev:0}]),nature:'Hardy',rule:'Gen VI–IX' as const,fixedHp:false,characteristic:null};
test('six-stat exact 31s; characteristic filters highest stat and modulo',()=>{
 const x=solveSixIV(base);assert.deepEqual(x.candidates,Array.from({length:6},()=>[31]));
 assert.equal(solveSixIV({...base,characteristic:{stat:1,remainder:1}}).matchedNatures,1);
 assert.equal(solveSixIV({...base,characteristic:{stat:1,remainder:2}}).matchedNatures,0);
});
test('shared nature, unknown EV total budget and non-maximum characteristic',()=>{
 const impossible={...base,observations:Array.from({length:6},(_,i)=>[{level:100,stat:statValue(100,31,252,100,1,i===0),ev:null}])};
 assert.equal(solveSixIV(impossible).matchedNatures,0);
 const mixed={...base,observations:base.observations.map((s,i)=>i===1?[{level:100,stat:235,ev:0}]:s)};
 assert.equal(solveSixIV({...mixed,characteristic:{stat:1,remainder:0}}).matchedNatures,0);
 assert.equal(solveSixIV({...base,nature:'Unknown'}).matchedNatures,5);
});
test('adventure choices change team, energy and score with explicit finish',()=>{
 let s=adventureStart();for(const choice of ['Recruit','Recruit','Explore','Rest','Rest','Explore'] as const)s=advanceAdventure(s,['a','b'],choice,()=>0);
 assert.equal(s.finished,true);assert.equal(s.won,true);assert.equal(s.team.length,2);assert.equal(s.stage,6);assert.throws(()=>advanceAdventure(s,['a'],'Rest',()=>0));
 let lost=adventureStart();lost=advanceAdventure(lost,['a'],'Explore',()=>.99);lost=advanceAdventure(lost,['a'],'Explore',()=>.99);assert.equal(lost.finished,true);assert.equal(lost.won,false);
});
