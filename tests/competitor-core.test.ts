import test from 'node:test';
import assert from 'node:assert/strict';
import type {Creature} from '../src/data/catalog';
import {showdownRoster,sharePayload,readSharePayload,existingTypePairs,guessFeedback,dailyProgress,historicalBaseStat} from '../src/lib/competitor-core.ts';
const a:Creature={id:1,name:'Bulbasaur',identifier:'bulbasaur',generation:1,types:['Grass','Poison'],stats:[45,49,49,65,65,45],stage:'Basic',rarity:'Standard',ability:'Overgrow'};
const b:Creature={...a,id:2,name:'Ivysaur',identifier:'ivysaur',stage:'Middle',stats:[60,62,63,80,80,60]};
test('Showdown roster text preserves simulated traits',()=>{assert.equal(showdownRoster([a],()=>({shiny:true,sex:'Male',nature:'Timid',ability:'Overgrow'})),'Bulbasaur (M)\nAbility: Overgrow\nShiny: Yes\nTimid Nature');assert.throws(()=>showdownRoster([{...a,identifier:undefined}],()=>({shiny:false,sex:'',nature:'',ability:''})));});
test('bounded shares round trip and reject oversized input',()=>{const value={'1:Grass':1};assert.deepEqual(readSharePayload(sharePayload(value)),value);assert.throws(()=>sharePayload('x'.repeat(12001)));assert.throws(()=>readSharePayload('x'.repeat(12001)));});
test('existing dual types deduplicate order and respect allowed types',()=>{assert.equal(existingTypePairs([a,b,{...a,types:['Poison','Grass']}],['Grass','Poison']).length,1);assert.deepEqual(existingTypePairs([a,b],['Grass']),[]);});
test('guess feedback uses actual attributes and directional comparison',()=>{const rows=guessFeedback(a,b);assert.deepEqual(rows.find(x=>x[0]==='Types'),['Types','Grass/Poison','Match']);assert.equal(rows.find(x=>x[0]==='Base stat total')?.[2],'Target higher');assert.equal(rows.find(x=>x[0]==='Stage')?.[2],'Different');});
test('daily result replay cannot change wins and streaks',()=>{const p=dailyProgress({'2026-11-27':true,'2026-11-28':true},'2026-11-29',true);assert.equal(p.streak,3);assert.equal(p.wins,3);assert.equal(dailyProgress(p.days,'2026-11-29',false).wins,3);assert.equal(dailyProgress(p.days,'2026-11-30',false).streak,0);});

test('historical stat lookup uses earliest applicable end boundary, rejects pre-debut and alternate forms',()=>{const p={...a,isDefault:true,pastStats:[{through:5,stat:2,value:30},{through:7,stat:2,value:35}]};assert.equal(historicalBaseStat(p,2,3),30);assert.equal(historicalBaseStat(p,2,6),35);assert.equal(historicalBaseStat(p,2,8),49);assert.throws(()=>historicalBaseStat({...p,generation:6},2,5));assert.throws(()=>historicalBaseStat({...p,isDefault:false},2,5));});
