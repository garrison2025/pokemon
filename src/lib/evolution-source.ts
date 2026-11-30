import {coverage} from '../data/catalog-version.mjs';
import {csv,pin} from '../data/catalog-source.mjs';
import type {Creature} from '../data/catalog';
type Row=Record<string,string>;
export type EvolutionRule={id:string;species:string;version:string;conditions:string[]};
type NormalizedRule=EvolutionRule&{targetId:number};
const sourceFiles=['pokemon_evolution','evolution_triggers','version_groups','items','locations','moves','regions','pokemon_forms'] as const;
type SourceTables=Record<string,Row[]>;
export async function loadEvolutionSource(){
 const tables:SourceTables={},manifest:Record<string,{url:string;sha256:string;rows:number}>={};
 for(let i=0;i<sourceFiles.length;i+=4){
  const batch=await Promise.all(sourceFiles.slice(i,i+4).map(async name=>{
   const url='https://raw.githubusercontent.com/PokeAPI/pokeapi/'+pin+'/data/v2/csv/'+name+'.csv';
   const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});
   if(!res.ok)throw Error(name+' HTTP '+res.status);
   const bytes=await res.arrayBuffer(),rows=csv(new TextDecoder().decode(bytes));
   const sha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   return {name,rows,entry:{url,sha256,rows:rows.length}};
  }));
  for(const {name,rows,entry} of batch){tables[name]=rows;manifest[name]=entry;}
 }
 if(tables.pokemon_evolution.length!==coverage.evolutionRules||new Set(tables.pokemon_evolution.map(r=>r.id)).size!==coverage.evolutionRules)throw Error('Unexpected evolution source coverage');
 return {tables,manifest};
}
const pretty=(s:string)=>s.split('-').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
export function normalizeEvolutionRules(t:SourceTables,catalog:Creature[]):NormalizedRule[]{
 const species=new Map(catalog.filter(x=>x.isDefault).map(x=>[String(x.speciesId),x.name]));
 const map=(key:string)=>new Map(t[key].map(r=>[r.id,pretty(r.identifier)]));
 const maps:Record<string,Map<string,string>>={evolution_trigger_id:map('evolution_triggers'),version_group_id:map('version_groups'),trigger_item_id:map('items'),held_item_id:map('items'),location_id:map('locations'),known_move_id:map('moves'),used_move_id:map('moves'),region_id:map('regions'),required_pokemon_form_id:map('pokemon_forms'),evolved_pokemon_form_id:map('pokemon_forms'),party_species_id:species,trade_species_id:species};
 const labels:Record<string,string>={evolution_trigger_id:'Trigger',trigger_item_id:'Use item',minimum_level:'Minimum level',gender_id:'Gender ID',location_id:'Location',held_item_id:'Held item',time_of_day:'Time',known_move_id:'Known move',known_move_type_id:'Known move type ID',minimum_happiness:'Minimum happiness',minimum_beauty:'Minimum beauty',minimum_affection:'Minimum affection',relative_physical_stats:'Relative Attack/Defense',party_species_id:'Party species',party_type_id:'Party type ID',trade_species_id:'Trade species',needs_overworld_rain:'Overworld rain',turn_upside_down:'Turn upside down',needs_multiplayer:'Multiplayer',near_special_rock:'Special rock',region_id:'Region',required_pokemon_form_id:'Required form',evolved_pokemon_form_id:'Evolved form',used_move_id:'Used move',minimum_move_count:'Minimum move count',minimum_steps:'Minimum steps',minimum_damage_taken:'Minimum damage taken',nature_bitmask:'Nature mask',condition_expression:'Source condition expression',percentage_chance:'Chance (%)'};
 const flags=new Set(['needs_overworld_rain','turn_upside_down','needs_multiplayer','near_special_rock']);
 const typeNames=['','Normal','Fighting','Flying','Poison','Ground','Rock','Bug','Ghost','Steel','Fire','Water','Grass','Electric','Psychic','Ice','Dragon','Dark','Fairy'];
 return t.pokemon_evolution.map(row=>{
  const conditions:string[]=[];
  for(const [k,label] of Object.entries(labels)){const v=row[k];if(v===''||v===undefined||(flags.has(k)&&v==='0'))continue;const value=flags.has(k)?v==='1'?'Yes':v:k==='gender_id'?v==='1'?'Female':v==='2'?'Male':v:k==='relative_physical_stats'?v==='-1'?'Attack < Defense':v==='0'?'Attack = Defense':v==='1'?'Attack > Defense':v:k==='known_move_type_id'||k==='party_type_id'?typeNames[Number(v)]||v:maps[k]?.get(v)||v;conditions.push(label+': '+value);}
  if(!species.has(row.evolved_species_id))throw Error('Unknown evolution target '+row.evolved_species_id);
  return {targetId:Number(row.evolved_species_id),id:row.id,species:species.get(row.evolved_species_id)||'Species '+row.evolved_species_id,version:maps.version_group_id.get(row.version_group_id)||'Source version '+row.version_group_id,conditions};
 });
}

let loaded:Promise<NormalizedRule[]>|undefined;
export function validEvolutionSnapshot(value:unknown):value is {schema:1;pin:string;rules:NormalizedRule[]}{
 if(!value||typeof value!=='object')return false;
 const s=value as {schema:number;pin:string;rules:NormalizedRule[]};
 return s.schema===1&&s.pin===pin&&Array.isArray(s.rules)&&s.rules.length===coverage.evolutionRules&&new Set(s.rules.map(r=>r?.id)).size===coverage.evolutionRules&&s.rules.every(r=>r&&typeof r.id==='string'&&/^\d+$/.test(r.id)&&Number.isInteger(r.targetId)&&r.targetId>0&&r.targetId<=coverage.defaultSpecies&&typeof r.species==='string'&&r.species.length>0&&typeof r.version==='string'&&r.version.length>0&&Array.isArray(r.conditions)&&r.conditions.every(c=>typeof c==='string'));
}
async function loadRules(catalog:Creature[]){
 const marker=typeof document==='undefined'?null:document.querySelector<HTMLMetaElement>('meta[name="atlas-static-evolution"]');
 if(marker){
  const path=marker.content;
  if(!new RegExp('^/data/pokemon-evolution-v1-'+pin.slice(0,12)+'-[a-f0-9]{64}\\.json.test(path))throw Error('Invalid static evolution URL');
  const res=await fetch(path,{credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Error('Static evolution HTTP '+res.status);
  const bytes=await res.arrayBuffer();if(bytes.byteLength>1000000)throw Error('Evolution snapshot exceeds budget');
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(!path.endsWith('-'+digest+'.json'))throw Error('Static evolution checksum mismatch');
  const data:unknown=JSON.parse(new TextDecoder().decode(bytes));
  if(!validEvolutionSnapshot(data))throw Error('Unexpected static evolution schema');
  const species=new Map(catalog.filter(c=>c.isDefault).map(c=>[c.speciesId,c.name]));
  if(data.rules.some(r=>species.get(r.targetId)!==r.species))throw Error('Evolution catalog mismatch');
  return data.rules;
 }
 return normalizeEvolutionRules((await loadEvolutionSource()).tables,catalog);
}
export async function evolutionRules(creature:Creature,catalog:Creature[]):Promise<EvolutionRule[]>{
 if(!loaded)loaded=loadRules(catalog).catch(e=>{loaded=undefined;throw e;});
 const rules=await loaded,sid=creature.speciesId??creature.id;
 const children=new Set(catalog.filter(x=>x.isDefault&&x.evolvesFrom===sid).map(x=>x.speciesId));
 return rules.filter(r=>r.targetId===sid||children.has(r.targetId)).map(({targetId,...rule})=>rule);
}
).test(path))throw Error('Invalid static evolution URL');
  const res=await fetch(path,{credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Error('Static evolution HTTP '+res.status);
  const bytes=await res.arrayBuffer();if(bytes.byteLength>1000000)throw Error('Evolution snapshot exceeds budget');
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(!path.endsWith('-'+digest+'.json'))throw Error('Static evolution checksum mismatch');
  const data:unknown=JSON.parse(new TextDecoder().decode(bytes));
  if(!validEvolutionSnapshot(data))throw Error('Unexpected static evolution schema');
  const species=new Map(catalog.filter(c=>c.isDefault).map(c=>[c.speciesId,c.name]));
  if(data.rules.some(r=>species.get(r.targetId)!==r.species))throw Error('Evolution catalog mismatch');
  return data.rules;
 }
 return normalizeEvolutionRules((await loadEvolutionSource()).tables,catalog);
}
export async function evolutionRules(creature:Creature,catalog:Creature[]):Promise<EvolutionRule[]>{
 if(!loaded)loaded=loadRules(catalog).catch(e=>{loaded=undefined;throw e;});
 const rules=await loaded,sid=creature.speciesId??creature.id;
 const children=new Set(catalog.filter(x=>x.isDefault&&x.evolvesFrom===sid).map(x=>x.speciesId));
 return rules.filter(r=>r.targetId===sid||children.has(r.targetId)).map(({targetId,...rule})=>rule);
}
