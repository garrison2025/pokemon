import {coverage,pin} from './catalog-version.mjs';
import {fetchPinnedSource} from './pinned-source-fetch.mjs';
export {pin};
// Stable output order with bounded concurrency; stop scheduling after a failure.
export async function mapBounded(items,limit,worker){
 if(!Number.isInteger(limit)||limit<1)throw Error('Invalid concurrency limit');
 const results=new Array(items.length);let cursor=0,failed=false;
 async function run(){while(!failed&&cursor<items.length){const i=cursor++;try{results[i]=await worker(items[i]);}catch(e){failed=true;throw e;}}}
 await Promise.all(Array.from({length:Math.min(limit,items.length)},run));
 return results;
}
// Shared source normalization: runs only on an explicit load or the private CLI.
const base='https://raw.githubusercontent.com/PokeAPI/pokeapi/'+pin+'/';
const assert={ok(v,m='Invalid source data'){if(!v)throw Error(m)},equal(a,b,m='Unexpected source value'){if(a!==b)throw Error(m)},deepEqual(a,b,m='Unexpected source values'){if(JSON.stringify(a)!==JSON.stringify(b))throw Error(m)}};
async function hash(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');}
export const files=['pokemon','pokemon_species','pokemon_species_names','pokemon_stats','pokemon_types','pokemon_abilities','abilities','types','pokemon_forms','pokemon_form_names','pokemon_egg_groups','egg_groups','pokedexes','pokemon_dex_numbers','pokedex_version_groups','version_groups','pokemon_stats_past'];
// Browser download scheduling is separate from canonical file/manifest ordering.
// Prioritize the largest source tables so they cannot become a late serial tail.
const largeTables=['pokemon_species_names','pokemon_form_names','pokemon_stats','pokemon_dex_numbers','pokemon_forms','pokemon_species','pokemon','pokemon_abilities','pokemon_types'];
export function catalogDownloadPlan(network, browser=false){
 if(!browser)return {order:[...files],concurrency:4};
 const constrained=network?.saveData===true||['slow-2g','2g'].includes(network?.effectiveType);
 const order=[...largeTables,...files.filter(file=>!largeTables.includes(file))];
 return {order,concurrency:constrained?3:6};
}
export function csv(text){
 const rows=[];let row=[],field='',quoted=false;
 for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'){if(text[i+1]==='"'){field+='"';i++;}else quoted=false;}else field+=ch;}
 else if(ch==='"'&&field==='')quoted=true;else if(ch===','){row.push(field);field='';}else if(ch==='\n'){row.push(field.replace(/\r$/,''));rows.push(row);row=[];field='';}else field+=ch;}
 if(quoted)throw Error('Unclosed CSV quote');if(row.length||field){row.push(field.replace(/\r$/,''));rows.push(row);}
 const header=rows.shift();return rows.filter(r=>r.some(Boolean)).map(r=>{assert.equal(r.length,header.length,'Malformed CSV row');return Object.fromEntries(header.map((h,i)=>[h,r[i]]));});
}
export async function loadCatalog(onProgress=()=>{},options={}){
const tables={},manifest={};
let completed=0;
// A bounded rolling queue, large tables first in browsers, avoids serial tails.
const plan=catalogDownloadPlan(options.network,options.browser===true);
const downloaded=await mapBounded(plan.order,plan.concurrency,async file=>{
 const url=base+'data/v2/csv/'+file+'.csv';const response=await fetchPinnedSource(url);assert.ok(response.ok,file+' '+response.status);const bytes=await response.arrayBuffer();const data=csv(new TextDecoder().decode(bytes));const entry={url,sha256:await hash(bytes),rows:data.length};onProgress(++completed,files.length+1);return {file,data,entry};
});
const byFile=new Map(downloaded.map(row=>[row.file,row]));
for(const file of files){const {data,entry}=byFile.get(file);tables[file]=data;manifest[file]=entry;}
let license=options.localLicense;
if(license===undefined){const response=await fetchPinnedSource(base+'LICENSE.md');assert.ok(response.ok);license=await response.text();}
assert.ok(typeof license==='string'&&license.includes('Pokémon character names are trademarks'));manifest.license={url:base+'LICENSE.md',sha256:await hash(new TextEncoder().encode(license))};
onProgress(++completed,files.length+1);
const byId=rows=>new Map(rows.map(r=>[Number(r.id),r]));
const group=(rows,key)=>{const map=new Map();for(const row of rows){const id=Number(row[key]);if(!map.has(id))map.set(id,[]);map.get(id).push(row);}return map};
const species=byId(tables.pokemon_species),types=byId(tables.types),abilities=byId(tables.abilities);
const names=new Map(tables.pokemon_species_names.filter(r=>r.local_language_id==='9').map(r=>[Number(r.pokemon_species_id),r.name]));
const statRows=group(tables.pokemon_stats,'pokemon_id'),typeRows=group(tables.pokemon_types,'pokemon_id'),abilityRows=group(tables.pokemon_abilities,'pokemon_id');
const parents=new Set(tables.pokemon_species.map(r=>Number(r.evolves_from_species_id)).filter(Boolean));
const title=s=>s.split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join(' ');
const formRows=group(tables.pokemon_forms,'pokemon_id'),eggRows=group(tables.pokemon_egg_groups,'species_id');
const formNames=new Map(tables.pokemon_form_names.filter(r=>r.local_language_id==='9').map(r=>[Number(r.pokemon_form_id),r]));
const eggLabels=['','Monster','Water 1','Bug','Flying','Field','Fairy','Grass','Human-Like','Water 3','Mineral','Amorphous','Water 2','Ditto','Dragon','Undiscovered'];
const records=tables.pokemon.map(r=>{
 const sid=Number(r.species_id),pid=Number(r.id),id=pid,sp=species.get(sid),isDefault=r.is_default==='1';assert.ok(sp,'Missing species '+sid);const forms=formRows.get(pid)||[];assert.ok(forms.length,'Missing form '+id);const form=forms.find(x=>x.is_default==='1')||forms[0];const en=formNames.get(Number(form.id));const regional=/(?:^|-)(alola|galar|hisui|paldea)(?:-|$)/.exec(r.identifier)?.[1]||null;const category=isDefault?'Default':form.is_mega==='1'?'Mega':regional?'Regional':form.is_battle_only==='1'?'Battle-only':'Other';const eggGroups=(eggRows.get(sid)||[]).map(x=>eggLabels[Number(x.egg_group_id)]);assert.ok(eggGroups.length&&eggGroups.every(Boolean),'Egg groups '+sid);
 const nums=(statRows.get(pid)||[]).sort((a,b)=>Number(a.stat_id)-Number(b.stat_id));assert.deepEqual(nums.map(x=>Number(x.stat_id)),[1,2,3,4,5,6],'Stat IDs '+id);
 const tt=(typeRows.get(pid)||[]).sort((a,b)=>Number(a.slot)-Number(b.slot)).map(x=>title(types.get(Number(x.type_id)).identifier));
 const aa=(abilityRows.get(pid)||[]).sort((a,b)=>Number(a.slot)-Number(b.slot)).map(x=>({name:title(abilities.get(Number(x.ability_id)).identifier),hidden:x.is_hidden==='1'}));
 assert.ok(names.get(sid)&&tt.length>=1&&tt.length<=2&&new Set(tt).size===tt.length&&(!isDefault||aa.length),'Missing required fields '+id);
 const stage=sp.evolves_from_species_id?(parents.has(sid)?'Middle':'Final'):(parents.has(sid)?'Basic':'Single stage');
 const generation=Number(sp.generation_id),stats=nums.map(x=>Number(x.base_stat));
 assert.ok(Number.isInteger(generation)&&generation>=1&&generation<=9&&stats.every(n=>Number.isInteger(n)&&n>=1&&n<=255),'Invalid values '+id);
 const name=isDefault?names.get(sid):names.get(sid)+' ('+(en?.form_name||title(form.form_identifier||r.identifier))+')';return {id,speciesId:sid,name,generation,types:tt,stats,stage,rarity:sp.is_mythical==='1'?'Mythical':sp.is_legendary==='1'?'Legendary':'Standard',ability:aa.find(x=>!x.hidden)?.name||aa[0]?.name||'Not recorded',abilities:aa,heightDm:Number(r.height),weightHg:Number(r.weight),evolvesFrom:sp.evolves_from_species_id?Number(sp.evolves_from_species_id):null,isDefault,category,regional,battleOnly:form.is_battle_only==='1',eggGroups,genderRate:Number(sp.gender_rate),hatchCounter:sp.hatch_counter!==''&&Number.isInteger(Number(sp.hatch_counter))&&Number(sp.hatch_counter)>=0?Number(sp.hatch_counter):null,identifier:r.identifier};
}).sort((a,b)=>a.id-b.id);
assert.equal(new Set(records.map(x=>x.id)).size,records.length);assert.equal(records.filter(r=>r.isDefault).length,species.size,'Default species coverage');assert.equal(records.length,tables.pokemon.length,'Variety coverage');const labelCounts=new Map();for(const r of records)labelCounts.set(r.name,(labelCounts.get(r.name)||0)+1);for(const r of records)if(labelCounts.get(r.name)>1)r.name+=' · '+r.identifier;assert.equal(new Set(records.map(r=>r.name)).size,records.length,'Unique display names');
const bulba=records.find(r=>r.id===1),pika=records.find(r=>r.id===25),mewtwo=records.find(r=>r.id===150);
assert.deepEqual(bulba.stats,[45,49,49,65,65,45]);assert.deepEqual(bulba.types,['Grass','Poison']);assert.equal(pika.name,'Pikachu');assert.deepEqual(pika.types,['Electric']);assert.equal(mewtwo.rarity,'Legendary');
// A regional dex is a species index, not a game transfer/encounter roster.
const dexById=byId(tables.pokedexes),versionById=byId(tables.version_groups),dexBySpecies=group(tables.pokemon_dex_numbers,'species_id'),linksByDex=group(tables.pokedex_version_groups,'pokedex_id'),pastByPokemon=group(tables.pokemon_stats_past,'pokemon_id');
assert.equal(tables.pokemon_dex_numbers.length,coverage.csvRows.pokemon_dex_numbers);assert.equal(tables.pokedexes.length,coverage.csvRows.pokedexes);assert.equal(tables.pokedex_version_groups.length,coverage.csvRows.pokedex_version_groups);assert.equal(tables.version_groups.length,coverage.csvRows.version_groups);assert.equal(tables.pokemon_stats_past.length,coverage.csvRows.pokemon_stats_past);
for(const row of tables.pokemon_dex_numbers){assert.ok(species.has(Number(row.species_id))&&dexById.has(Number(row.pokedex_id))&&Number.isInteger(Number(row.pokedex_number))&&Number(row.pokedex_number)>=0,'Invalid dex link');}
for(const row of tables.pokedex_version_groups){assert.ok(dexById.has(Number(row.pokedex_id))&&versionById.has(Number(row.version_group_id)),'Invalid version link');}
for(const r of records){
 r.dexVersions=r.isDefault?[...new Set((dexBySpecies.get(r.speciesId)||[]).flatMap(d=>dexById.get(Number(d.pokedex_id)).is_main_series==='1'?(linksByDex.get(Number(d.pokedex_id))||[]).map(l=>versionById.get(Number(l.version_group_id)).identifier):[]))].sort():[];
 r.pastStats=(pastByPokemon.get(r.id)||[]).filter(x=>Number(x.stat_id)>=1&&Number(x.stat_id)<=6&&Number(x.generation_id)>=2).map(x=>({through:Number(x.generation_id),stat:Number(x.stat_id)-1,value:Number(x.base_stat)})).sort((a,b)=>a.through-b.through||a.stat-b.stat);
 assert.ok(r.pastStats.every(x=>Number.isInteger(x.through)&&x.through<=9&&Number.isInteger(x.value)&&x.value>=1&&x.value<=255),'Invalid past stat');
}
assert.ok(pika.dexVersions.includes('red-blue'));assert.ok(!mewtwo.dexVersions.includes('scarlet-violet'));
const snapshot={schema:2,source:'PokeAPI/pokeapi',pin,manifest,license,records};
return snapshot;
}
