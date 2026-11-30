import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coverageFrom,compatibleCatalog,repos} from '../scripts/semimonthly-maintenance.mjs';
const old=JSON.parse(readFileSync('src/data/maintenance-coverage.json','utf8'));
test('single manifest supplies counts and source pins without rewriting business code',()=>{
 assert.equal(old.records,old.defaultSpecies+old.alternateVarieties);
 assert.match(old.pins.catalog,/^[a-f0-9]{40}$/);assert.match(old.pins.api,/^[a-f0-9]{40}$/);assert.match(old.pins.art,/^[a-f0-9]{40}$/);
 assert.ok(old.previousCatalogPins.every((p:string)=>/^[a-f0-9]{40}$/.test(p)&&p!==old.pins.catalog));
 const runtime=readFileSync('src/data/catalog.ts','utf8'),validator=readFileSync('src/data/catalog-validation.ts','utf8');assert.match(runtime,/from ['"]\.\/catalog-validation['"]/);assert.match(validator,/coverage\.records/);assert.match(validator,/coverage\.defaultSpecies/);assert.match(validator,/from ['"]\.\/catalog-version\.mjs['"]/);
});
test('coverage is computed from actual identities and source rows; unsupported holes block',()=>{
 const base={records:[{id:1,isDefault:true,generation:9,abilities:['x']},{id:10001,isDefault:false,generation:9,abilities:[]}],manifest:Object.fromEntries(Object.keys(old.csvRows).map(k=>[k,{rows:1}]))};
 const result=coverageFrom(base,3);
 assert.equal(result.records,2);assert.equal(result.evolutionRules,3);assert.equal(Object.hasOwn(result,'normalMissing'),false);assert.equal(Object.hasOwn(result,'shinyMissing'),false);assert.deepEqual(result.missingAbilityIds,[10001]);assert.throws(()=>coverageFrom({...base,records:[{id:2,isDefault:true,abilities:[]}]},3));
});
test('new default in supported generation allowed; unsupported generation rejected',()=>{
 const r={id:1,speciesId:1,identifier:'a',isDefault:true,generation:1,types:['Grass'],stats:[45,49,49,65,65,45]},n={...r,id:2,speciesId:2,identifier:'b',generation:9};
 const a={license:'same',records:[r]};assert.deepEqual(compatibleCatalog(a,{...a,records:[r,n]}),[2]);assert.throws(()=>compatibleCatalog(a,{...a,records:[r,{...n,generation:10}]}));
});

test('automatic maintenance uses only active factual sources, not archived artwork',()=>{assert.deepEqual(Object.keys(repos),['catalog','api']);assert.match(old.pins.art,/^[a-f0-9]{40}$/);assert.ok(Array.isArray(old.normalMissing)&&Array.isArray(old.shinyMissing));const script=readFileSync('scripts/semimonthly-maintenance.mjs','utf8');assert.doesNotMatch(script,/repos\.art|sprites\/pokemon\/other\/official-artwork/);});
