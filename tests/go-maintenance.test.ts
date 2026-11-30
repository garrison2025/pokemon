import test from 'node:test';
import assert from 'node:assert/strict';
import {auditGo} from '../scripts/go-maintenance.mjs';
const rows=Array.from({length:1000},(_,i)=>({pokemon_id:i+1,pokemon_name:'Test '+(i+1),form:'Normal',base_attack:i===1?151:118,base_defense:i===1?143:111,base_stamina:i===1?155:128}));
const branches=Array.from({length:350},(_,i)=>({pokemon_id:i+1,form:'Normal',evolutions:[{pokemon_id:i+2,form:'Normal',candy_required:25}]}));
test('GO audit shares runtime normalization and verifies relation and CP',()=>{const a=auditGo(rows,branches);assert.equal(a.records,1000);assert.equal(a.edges,350);assert.equal(a.pass,true);});
test('GO audit blocks collapsed, conflicting and broken source data',()=>{
 assert.throws(()=>auditGo(rows.slice(0,10),branches));assert.throws(()=>auditGo(rows,branches.slice(0,10)));
 assert.throws(()=>auditGo([...rows,{...rows[1],base_attack:1}],branches));
 assert.throws(()=>auditGo(rows,branches.map((r,i)=>i===0?{...r,evolutions:[{...r.evolutions[0],candy_required:999}]}:r)));
 assert.throws(()=>auditGo(rows,branches.map(r=>({...r,evolutions:[{pokemon_id:999999,form:'Normal'}]}))));
});
