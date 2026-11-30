import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {migrateCounts,updateArtwork} from '../scripts/maintenance-coverage.mjs';
import {coverageFrom,compatibleCatalog} from '../scripts/semimonthly-maintenance.mjs';
const old=JSON.parse(readFileSync('src/data/maintenance-coverage.json','utf8'));
test('count migration updates precise counts, not substrings in IDs or unrelated stats',()=>{
 const next={...old,records:old.records+2,defaultSpecies:old.defaultSpecies+1,alternateVarieties:old.alternateVarieties+1,evolutionRules:old.evolutionRules+1};
 const sample=[old.records,old.defaultSpecies,old.alternateVarieties,old.evolutionRules,old.records.toLocaleString('en-US'),'1'+old.records,'31'].join(' ');
 assert.equal(migrateCounts(sample,old,next),[next.records,next.defaultSpecies,next.alternateVarieties,next.evolutionRules,next.records.toLocaleString('en-US'),'1'+old.records,'31'].join(' '));
 const art=updateArtwork(readFileSync('src/lib/reference-artwork.ts','utf8'),old,next);assert.ok(art.includes('id<='+next.defaultSpecies));assert.ok(art.includes('id<='+(10000+next.alternateVarieties)));
});
test('coverage is computed from actual identities and source rows; unsupported holes block',()=>{
 const base={records:[{id:1,isDefault:true,generation:9,abilities:['x']},{id:10001,isDefault:false,generation:9,abilities:[]}],manifest:Object.fromEntries(Object.keys(old.csvRows).map(k=>[k,{rows:1}]))};
 const result=coverageFrom(base,3,new Map([['1.png',{}]]),new Map([['1.png',{}],['10001.png',{}]]));
 assert.equal(result.records,2);assert.equal(result.evolutionRules,3);assert.deepEqual(result.normalMissing,[10001]);assert.deepEqual(result.shinyMissing,[]);assert.deepEqual(result.missingAbilityIds,[10001]);assert.throws(()=>coverageFrom({...base,records:[{id:2,isDefault:true,abilities:[]}]},3,new Map(),new Map()));
});
test('new default in supported generation allowed; unsupported generation rejected',()=>{
 const r={id:1,speciesId:1,identifier:'a',isDefault:true,generation:1,types:['Grass'],stats:[45,49,49,65,65,45]},n={...r,id:2,speciesId:2,identifier:'b',generation:9};
 const a={license:'same',records:[r]};assert.deepEqual(compatibleCatalog(a,{...a,records:[r,n]}),[2]);assert.throws(()=>compatibleCatalog(a,{...a,records:[r,{...n,generation:10}]}));
});
