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
const coverage=JSON.parse(await readFile('src/data/maintenance-coverage.json','utf8'));
assert.equal(records.length,coverage.records);
// Preserve the previously audited 1,351 identities independently of any new records.
const original=c=>c.id>=1&&c.id<=1025||c.id>=10001&&c.id<=10326;
assert.equal(records.filter(original).length,1351);
const skipped=[];
let matched=0,originalMatched=0,originalSkipped=0;
for(const c of records){
 let name;
 try{name=showdownSpecies(c);}catch(e){assert.match(String(e),/Exact Showdown form mapping unavailable/);skipped.push(c.identifier);if(original(c))originalSkipped++;continue;}
 const resolved=Dex.species.get(name);
 assert.equal(resolved.exists,true,c.identifier+' → '+name);
 assert.equal(resolved.num,c.speciesId,c.identifier+' → '+resolved.name);
 const text=showdownRoster([c],()=>({shiny:false,sex:'',nature:'',ability:''}));
 const parsed=Teams.import(text);
 assert.equal(parsed?.length,1,c.identifier);
 assert.equal(Dex.species.get(parsed[0].species).id,resolved.id,c.identifier);
 matched++;if(original(c))originalMatched++;
}
assert.equal(originalMatched,1337);
assert.equal(originalSkipped,14);
assert.equal(matched+skipped.length,coverage.records);
for(const [identifier,name,ability] of [['zygarde-10-power-construct','Zygarde-10%','Power Construct'],['zygarde-50-power-construct','Zygarde','Power Construct'],['rockruff-own-tempo','Rockruff-Dusk','Own Tempo']]){
 const c=records.find(r=>r.identifier===identifier);assert.ok(c,identifier);
 const dex=Dex.species.get(name);assert.equal(dex.exists,true);assert.ok(Object.values(dex.abilities).includes(ability),identifier);
 assert.deepEqual(Object.values(dex.baseStats),c.stats,identifier);
 const parsed=Teams.import(showdownRoster([c],()=>({shiny:false,sex:'',nature:'',ability:'Unknown'})));
 assert.equal(Dex.species.get(parsed[0].species).id,dex.id,identifier);assert.equal(parsed[0].ability,ability,identifier);
}
const b=records.find(c=>c.identifier==='bulbasaur');
assert.ok(b);
const p=Teams.import(showdownRoster([b],()=>({shiny:true,sex:'Male',nature:'Timid',ability:'Overgrow'})));
assert.equal(p?.[0].species,'Bulbasaur');
assert.equal(p[0].shiny,true);
assert.equal(p[0].gender,'M');
assert.equal(p[0].nature,'Timid');
assert.equal(p[0].ability,'Overgrow');
console.log(JSON.stringify({matched,skipped,scope:'Actual Teams.import, species resolution and simulated trait text; not competitive legality'},null,2));
