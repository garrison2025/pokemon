import test from 'node:test';
import assert from 'node:assert/strict';
import {hiddenAbilityOdds,historicalShiny,abilityGames,abilityPairs,shinyGames} from '../src/lib/historical-breeding.ts';
import {atLeastOne} from '../src/lib/breeding.ts';
test('hidden ability rules cover all supported game and pairing combinations',()=>{
 const expected=[[0,0,0],[.6,0,0],[.8,0,0],[.6,.6,.6]];
 for(const [i,g] of abilityGames.entries())for(const [j,p] of abilityPairs.entries()){
  assert.equal(hiddenAbilityOdds(g,p,true,true),expected[i][j]);
  assert.equal(hiddenAbilityOdds(g,p,false,true),0);
  assert.equal(hiddenAbilityOdds(g,p,true,false),0);
 }
});
test('shiny base odds by generation and complete available bonus combinations',()=>{
 const expected=[[1,null,null,null],[1,5,null,null],[1,6,null,null],[1,6,3,8],[1,6,3,8],[1,6,2,8]];
 for(const [i,g] of shinyGames.entries())for(const [j,[m,c]] of [[false,false],[true,false],[false,true],[true,true]].entries()){
  const r=expected[i][j];if(r===null){assert.throws(()=>historicalShiny(g,m,c));continue;}
  const x=historicalShiny(g,m,c);assert.equal(x.rolls,r);assert.equal(x.denominator,i<4?8192:4096);
  assert.ok(Math.abs(x.probability-(1-(1-1/x.denominator)**r))<1e-14);
 }
});
test('batch odds handle certainty and impossibility without invalid values',()=>{
 assert.equal(atLeastOne(0,1000000),0);assert.equal(atLeastOne(1,1000000),1);
 assert.ok(Math.abs(atLeastOne(.6,2)-.84)<1e-12);
});
