import test from 'node:test';
import assert from 'node:assert/strict';
import {ivCandidates,statValue} from '../src/lib/engine.ts';

test('Gen III–V accepts 255 EV; Gen VI–IX rejects it',()=>{
 const observations=[{level:100,stat:197,ev:255}];
 assert.deepEqual(ivCandidates(49,observations,1,false,{rule:'Gen III–V'}),[31]);
 assert.throws(()=>ivCandidates(49,observations,1,false,{rule:'Gen VI–IX'}));
 assert.deepEqual(ivCandidates(49,[{level:100,stat:197,ev:252}],1),[31]);
});
test('known changing EV observations require explicit separate-EV mode',()=>{
 const obs=[{level:100,stat:134,ev:0},{level:100,stat:197,ev:252}];
 assert.deepEqual(ivCandidates(49,obs,1),[]);
 assert.deepEqual(ivCandidates(49,obs,1,false,{evMode:'per-observation'}),[31]);
});
test('unknown EV may differ but the nature multiplier must be shared',()=>{
 const obs=[{level:100,stat:134,ev:0},{level:100,stat:197,ev:null}];
 assert.deepEqual(ivCandidates(49,obs,1),[]);
 assert.deepEqual(ivCandidates(49,obs,1,false,{evMode:'per-observation'}),[31]);
 assert.deepEqual(ivCandidates(49,[{level:100,stat:120,ev:0},{level:100,stat:147,ev:0}],null,false,{evMode:'per-observation'}),[]);
});
test('Shedinja fixed HP does not imply a specific IV and still validates EV consistency',()=>{
 const obs=[{level:50,stat:1,ev:0},{level:100,stat:1,ev:4}];
 assert.deepEqual(ivCandidates(1,obs,1,true,{fixedHp:true}),[]);
 assert.deepEqual(ivCandidates(1,obs,1,true,{fixedHp:true,evMode:'per-observation'}),Array.from({length:32},(_,i)=>i));
 assert.deepEqual(ivCandidates(1,[{level:50,stat:2,ev:0}],1,true,{fixedHp:true}),[]);
});
test('HP and nature rounding against independent level-100 examples',()=>{
 assert.equal(statValue(49,31,0,100,1,true),239);
 assert.equal(statValue(49,31,0,100,.9,false),120);
 assert.equal(statValue(49,31,0,100,1.1,false),147);
 assert.deepEqual(ivCandidates(49,[{level:100,stat:239,ev:0}],null,true),[31]);
});
