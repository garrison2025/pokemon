import test from 'node:test';
import assert from 'node:assert/strict';
import {mapBounded} from '../src/data/catalog-source.mjs';
import {goCP,solveGo,cpmValues} from '../src/lib/go-engine.ts';

test('catalog queue starts next request without waiting for slow earlier request and preserves order',async()=>{
 let active=0,max=0;const started:number[]=[];
 let release!:()=>void;
 const slow=new Promise<void>(r=>{release=r});
 let next!:()=>void;
 const advanced=new Promise<void>(r=>{next=r});
 const work=mapBounded([0,1,2,3,4,5],4,async n=>{
  started.push(n);max=Math.max(max,++active);
  if(n===0)await slow;
  if(n===4)next();
  active--;return n*2;
 });
 await advanced;assert.ok(started.includes(4));assert.ok(max<=4);
 release();assert.deepEqual(await work,[0,2,4,6,8,10]);
 assert.deepEqual(await mapBounded([],4,async n=>n),[]);
 await assert.rejects(mapBounded([1],0,async n=>n));
});
test('catalog queue propagates failures without starting remaining work',async()=>{
 const started:number[]=[];
 await assert.rejects(mapBounded([0,1,2],1,async n=>{started.push(n);throw Error('test failure')}),/test failure/);
 assert.deepEqual(started,[0]);
});
// Independent reference CP chart: https://mattsimplified.com/tools/hundo-checker/
// Cross-check: https://db.pokemongohub.net/pokemon/1 and /pokemon/2.
test('GO published perfect CP at research, raid and weather-boosted levels',()=>{
 const before=[118,111,128] as const,after=[151,143,155] as const,iv=[15,15,15] as const;
 for(const [level,cp,evolved] of [[15,477,728],[20,637,970],[25,796,1213]]){
  const m=cpmValues[(level-1)*2];
  assert.equal(goCP(before,iv,m),cp);assert.equal(goCP(after,iv,m),evolved);
  const answer=solveGo({before,after,currentCP:cp,hp:null,level,ivs:iv});
  assert.equal(answer?.min,evolved);assert.equal(answer?.max,evolved);
 }
});
