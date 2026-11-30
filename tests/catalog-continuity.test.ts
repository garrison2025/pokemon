import test from 'node:test';
import assert from 'node:assert/strict';
import {fixedDailyPool,readMigratedToolValue,pruneCatalogCaches,dailyCohortSize} from '../src/lib/catalog-continuity.mjs';
import {seeded,sample} from '../src/lib/engine.ts';
test('daily answer stable under added species, alternate forms and reorder',()=>{
 const base=Array.from({length:dailyCohortSize},(_,i)=>({id:i+1,isDefault:true}));
 const next=[{id:1026,isDefault:true},{id:10001,isDefault:false},...base.slice().reverse()];
 for(const date of ['2026-11-30','2026-12-01','2027-01-15'])assert.equal(sample(fixedDailyPool(next),1,seeded(date))[0].id,sample(base,1,seeded(date))[0].id);
 assert.throws(()=>fixedDailyPool(base.slice(1)));
});
test('history, saved teams, ranking and daily progress migrate independently without overriding current or demo data',()=>{
 const old='local-v2-aaaaaaaaaaaa',latest='local-v2-bbbbbbbbbbbb',root='atlas:v1:G01:',db=new Map<string,string>();
 for(const suffix of ['',':saved-teams',':favorite-v2',':generation-type-grid-v1',':names',':daily-progress'])db.set(root+old+suffix,'legacy'+suffix);
 db.set(root.slice(0,-1),'demo');
 const read=(k:string)=>db.get(k)??null,write=(k:string,v:string)=>db.set(k,v);
 for(const suffix of ['',':saved-teams',':favorite-v2',':generation-type-grid-v1',':names',':daily-progress'])assert.equal(readMigratedToolValue(root+'real'+suffix,'G01',[latest,old],read,write),'legacy'+suffix);
 db.set(root+'real','new');assert.equal(readMigratedToolValue(root+'real','G01',[latest,old],read,write),'new');
 assert.equal(db.get(root.slice(0,-1)),'demo');assert.equal(db.get(root+old),'legacy');assert.equal(readMigratedToolValue('atlas:theme','G01',[old],read,write),null);
});
test('old generated caches pruned, history and rollback retained',()=>{
 const active='atlas:catalog:v2.1:'+'a'.repeat(12),stale='atlas:catalog:v2.1:'+'b'.repeat(12),history='atlas:v1:G01:real',s1='atlas:static-catalog:'+'a'.repeat(64),s2='atlas:static-catalog:'+'b'.repeat(64),s3='atlas:static-catalog:'+'c'.repeat(64);
 const db=new Map([active,stale,history,s1,s2,s3].map(k=>[k,'data']));const storage={get length(){return db.size},key(i:number){return [...db.keys()][i]},removeItem(k:string){db.delete(k)}};
 pruneCatalogCaches(storage,active);assert.ok(!db.has(stale)&&db.has(history)&&db.has(active));pruneCatalogCaches(storage,s3);assert.ok(!db.has(s1)&&db.has(s2)&&db.has(s3)&&db.has(history));
});
