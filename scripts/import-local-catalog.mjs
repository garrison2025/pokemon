// Opt-in local development only. Never commits or publishes downloaded datasets.
import {mkdir,writeFile,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const pin='de6760be38b60a3024f1d9054330ff265f0dc619';
const dir=new URL('../src/data/',import.meta.url);
const dest=new URL('local-catalog.json',dir);
const base='https://raw.githubusercontent.com/PokeAPI/pokeapi/'+pin+'/';
await rm(dest,{force:true});
const files=['pokemon','pokemon_species','pokemon_species_names','pokemon_stats','pokemon_types','pokemon_abilities','abilities','types','pokemon_forms','pokemon_form_names','pokemon_egg_groups','egg_groups'];
function csv(text){
 const rows=[];let row=[],field='',quoted=false;
 for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'){if(text[i+1]==='"'){field+='"';i++;}else quoted=false;}else field+=ch;}
 else if(ch==='"'&&field==='')quoted=true;else if(ch===','){row.push(field);field='';}else if(ch==='\n'){row.push(field.replace(/\r$/,''));rows.push(row);row=[];field='';}else field+=ch;}
 if(quoted)throw Error('Unclosed CSV quote');if(row.length||field){row.push(field.replace(/\r$/,''));rows.push(row);}
 const header=rows.shift();return rows.filter(r=>r.some(Boolean)).map(r=>{assert.equal(r.length,header.length,'Malformed CSV row');return Object.fromEntries(header.map((h,i)=>[h,r[i]]));});
}
const tables={},manifest={};
for(const file of files){const url=base+'data/v2/csv/'+file+'.csv';const response=await fetch(url,{signal:AbortSignal.timeout(30000)});assert.ok(response.ok,file+' '+response.status);const bytes=Buffer.from(await response.arrayBuffer());const data=csv(bytes.toString('utf8'));tables[file]=data;manifest[file]={url,sha256:createHash('sha256').update(bytes).digest('hex'),rows:data.length};}
const licenceResponse=await fetch(base+'LICENSE.md',{signal:AbortSignal.timeout(30000)});assert.ok(licenceResponse.ok);const license=await licenceResponse.text();assert.ok(license.includes('Pokémon character names are trademarks'));manifest.license={url:base+'LICENSE.md',sha256:createHash('sha256').update(license).digest('hex')};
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
 const name=isDefault?names.get(sid):names.get(sid)+' ('+(en?.form_name||title(form.form_identifier||r.identifier))+')';return {id,speciesId:sid,name,generation,types:tt,stats,stage,rarity:sp.is_mythical==='1'?'Mythical':sp.is_legendary==='1'?'Legendary':'Standard',ability:aa.find(x=>!x.hidden)?.name||aa[0]?.name||'Not recorded',abilities:aa,heightDm:Number(r.height),weightHg:Number(r.weight),evolvesFrom:sp.evolves_from_species_id?Number(sp.evolves_from_species_id):null,isDefault,category,regional,battleOnly:form.is_battle_only==='1',eggGroups,genderRate:Number(sp.gender_rate),identifier:r.identifier};
}).sort((a,b)=>a.id-b.id);
assert.equal(new Set(records.map(x=>x.id)).size,records.length);assert.equal(records.filter(r=>r.isDefault).length,species.size,'Default species coverage');assert.equal(records.length,tables.pokemon.length,'Variety coverage');const labelCounts=new Map();for(const r of records)labelCounts.set(r.name,(labelCounts.get(r.name)||0)+1);for(const r of records)if(labelCounts.get(r.name)>1)r.name+=' · '+r.identifier;assert.equal(new Set(records.map(r=>r.name)).size,records.length,'Unique display names');
const bulba=records.find(r=>r.id===1),pika=records.find(r=>r.id===25),mewtwo=records.find(r=>r.id===150);
assert.deepEqual(bulba.stats,[45,49,49,65,65,45]);assert.deepEqual(bulba.types,['Grass','Poison']);assert.equal(pika.name,'Pikachu');assert.deepEqual(pika.types,['Electric']);assert.equal(mewtwo.rarity,'Legendary');
const snapshot={schema:2,source:'PokeAPI/pokeapi',pin,manifest,license,records};
await mkdir(dir,{recursive:true});await writeFile(dest,JSON.stringify(snapshot));console.log('LOCAL ONLY: '+records.filter(r=>r.isDefault).length+' default species; '+records.filter(r=>!r.isDefault).length+' alternate varieties; '+records.filter(r=>!r.abilities.length).length+' records without ability data; '+new Set(records.map(r=>r.generation)).size+' generations; '+records.filter(r=>r.rarity==='Legendary').length+' legendary; '+records.filter(r=>r.rarity==='Mythical').length+' mythical. All records passed coverage and schema checks. '+files.length+' CSV hashes recorded. No sprites or flavor text.');
