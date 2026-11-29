import test from 'node:test';
import assert from 'node:assert/strict';
import {natureOdds,regionalOffspring} from '../src/lib/nature-form-rules.ts';
const a={nature:'Jolly',stone:true},b={nature:'Adamant',stone:false};
const close=(x:number,y:number)=>assert.ok(Math.abs(x-y)<1e-12);
test('historical nature rules separate forced chance and random fallback',()=>{
 close(natureOdds('Ruby / Sapphire / FRLG','Female + male',a,b,'Jolly',false).probability,1/25);
 close(natureOdds('Emerald','Female + male',a,b,'Jolly',false).probability,.52);
 close(natureOdds('Emerald','Female + male',a,b,'Adamant',false).probability,.02);
 close(natureOdds('Emerald','Male / genderless + Ditto',a,b,'Jolly',false).probability,.04);
 close(natureOdds('Diamond / Pearl / Platinum','Female + male',a,b,'Jolly',true).probability,.04);
 close(natureOdds('HeartGold / SoulSilver','Female + male',a,b,'Jolly',true).probability,.04);
 close(natureOdds('Black / White','Female + male',a,b,'Jolly',true).probability,.52);
 close(natureOdds('Black 2 / White 2 and later','Female + male',a,b,'Jolly',true).probability,1);
 close(natureOdds('Black 2 / White 2 and later','Female + male',a,{...b,stone:true},'Jolly',false).probability,.5);
 assert.throws(()=>natureOdds('Black / White','Female + male',a,{...b,stone:true},'Jolly',false));
});
test('regional form falls back to native, then qualifying holder and maternal priority',()=>{
 assert.equal(regionalOffspring({native:'Paldean',mother:null,other:null,stunfiskSwsh:false}).form,'Paldean');
 assert.equal(regionalOffspring({native:'Galarian',mother:null,other:'Alolan',stunfiskSwsh:false}).form,'Alolan');
 assert.equal(regionalOffspring({native:'Standard',mother:'Alolan',other:'Galarian',stunfiskSwsh:false}).form,'Alolan');
 assert.equal(regionalOffspring({native:'Galarian',mother:'Galarian',other:'Standard',stunfiskSwsh:true}).form,'Standard');
 assert.throws(()=>regionalOffspring({native:'Standard',mother:null,other:null,stunfiskSwsh:true}));
});
