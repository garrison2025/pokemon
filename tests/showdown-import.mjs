import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {showdownSpecies,showdownRoster} from '../src/lib/competitor-core.ts';
const root=process.env.SHOWDOWN_TEST_ROOT;
assert.ok(root,'Isolated Showdown test package is required');
const {Teams,Dex}=createRequire(join(root,'package.json'))('pokemon-showdown');
const catalog=JSON.parse(await readFile('src/data/local-catalog.json','utf8'));
const records=catalog.records;
assert.equal(records.length,1351);
const skipped=[];
let matched=0;
for(const c of records){
 let name;
 try{name=showdownSpecies(c);}catch(e){assert.match(String(e),/Exact Showdown form mapping unavailable/);skipped.push(c.identifier);continue;}
 const resolved=Dex.species.get(name);
 assert.equal(resolved.exists,true,c.identifier+' → '+name);
 assert.equal(resolved.num,c.speciesId,c.identifier+' → '+resolved.name);
 const text=showdownRoster([c],()=>({shiny:false,sex:'',nature:'',ability:''}));
 const parsed=Teams.import(text);
 assert.equal(parsed?.length,1,c.identifier);
 assert.equal(Dex.species.get(parsed[0].species).id,resolved.id,c.identifier);
 matched++;
}
assert.equal(matched,1334);
assert.equal(skipped.length,17);
const b=records.find(c=>c.identifier==='bulbasaur');
assert.ok(b);
const p=Teams.import(showdownRoster([b],()=>({shiny:true,sex:'Male',nature:'Timid',ability:'Overgrow'})));
assert.equal(p?.[0].species,'Bulbasaur');
assert.equal(p[0].shiny,true);
assert.equal(p[0].gender,'M');
assert.equal(p[0].nature,'Timid');
assert.equal(p[0].ability,'Overgrow');
console.log(JSON.stringify({matched,skipped,scope:'Actual Teams.import, species resolution and simulated trait text; not competitive legality'},null,2));
