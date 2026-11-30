import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalogDownloadPlan,files,mapBounded} from '../src/data/catalog-source.mjs';
test('browser requests all and only the same pinned files, prioritizing large tables',()=>{
 const p=catalogDownloadPlan(undefined,true);
 assert.equal(p.concurrency,6);assert.equal(p.order.length,files.length);assert.deepEqual([...p.order].sort(),[...files].sort());
 assert.equal(p.order[0],'pokemon_species_names');assert.equal(p.order[1],'pokemon_form_names');assert.equal(p.order[2],'pokemon_stats');
 assert.deepEqual(catalogDownloadPlan(undefined,false),{order:files,concurrency:4});
 assert.equal(catalogDownloadPlan({saveData:true},true).concurrency,3);
 assert.equal(catalogDownloadPlan({effectiveType:'2g'},true).concurrency,3);
});
test('rolling browser queue never exceeds its connection budget and preserves order',async()=>{
 const plan=catalogDownloadPlan(undefined,true);let active=0,peak=0;
 const out=await mapBounded(plan.order,plan.concurrency,async file=>{active++;peak=Math.max(peak,active);await new Promise<void>(r=>queueMicrotask(r));active--;return file;});
 assert.deepEqual(out,plan.order);assert.equal(peak,6);assert.equal(active,0);
});
