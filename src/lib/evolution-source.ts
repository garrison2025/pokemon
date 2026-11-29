import {csv,pin} from '../data/catalog-source.mjs';
import type {Creature} from '../data/catalog';
type Row=Record<string,string>;
export type EvolutionRule={id:string;species:string;version:string;conditions:string[]};
let loaded:Promise<Record<string,Row[]>>|undefined;
const sourceFiles=['pokemon_evolution','evolution_triggers','version_groups','items','locations','moves','regions','pokemon_forms'] as const;
function load(){if(!loaded)loaded=Promise.all(sourceFiles.map(async name=>{const url='https://raw.githubusercontent.com/PokeAPI/pokeapi/'+pin+'/data/v2/csv/'+name+'.csv';const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});if(!res.ok)throw Error(name+' HTTP '+res.status);return [name,csv(await res.text())] as const})).then(rows=>{const t=Object.fromEntries(rows);if(t.pokemon_evolution.length!==702||new Set(t.pokemon_evolution.map(r=>r.id)).size!==702)throw Error('Unexpected evolution source coverage');return t;}).catch(e=>{loaded=undefined;throw e});return loaded;}
const pretty=(s:string)=>s.split('-').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
export async function evolutionRules(creature:Creature,catalog:Creature[]):Promise<EvolutionRule[]>{
 const t=await load();const sid=creature.speciesId??creature.id;
 const species=new Map(catalog.filter(x=>x.isDefault).map(x=>[String(x.speciesId),x.name]));
 const children=new Set(catalog.filter(x=>x.isDefault&&x.evolvesFrom===sid).map(x=>String(x.speciesId)));
 const map=(key:string)=>new Map(t[key].map(r=>[r.id,pretty(r.identifier)]));
 const maps:Record<string,Map<string,string>>={evolution_trigger_id:map('evolution_triggers'),version_group_id:map('version_groups'),trigger_item_id:map('items'),held_item_id:map('items'),location_id:map('locations'),known_move_id:map('moves'),used_move_id:map('moves'),region_id:map('regions'),required_pokemon_form_id:map('pokemon_forms'),evolved_pokemon_form_id:map('pokemon_forms'),party_species_id:species,trade_species_id:species};
 const labels:Record<string,string>={evolution_trigger_id:'Trigger',trigger_item_id:'Use item',minimum_level:'Minimum level',gender_id:'Gender ID',location_id:'Location',held_item_id:'Held item',time_of_day:'Time',known_move_id:'Known move',known_move_type_id:'Known move type ID',minimum_happiness:'Minimum happiness',minimum_beauty:'Minimum beauty',minimum_affection:'Minimum affection',relative_physical_stats:'Relative Attack/Defense',party_species_id:'Party species',party_type_id:'Party type ID',trade_species_id:'Trade species',needs_overworld_rain:'Overworld rain',turn_upside_down:'Turn upside down',needs_multiplayer:'Multiplayer',near_special_rock:'Special rock',region_id:'Region',required_pokemon_form_id:'Required form',evolved_pokemon_form_id:'Evolved form',used_move_id:'Used move',minimum_move_count:'Minimum move count',minimum_steps:'Minimum steps',minimum_damage_taken:'Minimum damage taken',nature_bitmask:'Nature mask',condition_expression:'Source condition expression',percentage_chance:'Chance (%)'};
 const flags=new Set(['needs_overworld_rain','turn_upside_down','needs_multiplayer','near_special_rock']);
 const typeNames=['','Normal','Fighting','Flying','Poison','Ground','Rock','Bug','Ghost','Steel','Fire','Water','Grass','Electric','Psychic','Ice','Dragon','Dark','Fairy'];
 return t.pokemon_evolution.filter(row=>row.evolved_species_id===String(sid)||children.has(row.evolved_species_id)).map(row=>{
  const conditions:string[]=[];
  for(const [k,label] of Object.entries(labels)){const v=row[k];if(v===''||v===undefined||(flags.has(k)&&v==='0'))continue;const value=flags.has(k)?v==='1'?'Yes':v:k==='gender_id'?v==='1'?'Female':v==='2'?'Male':v:k==='relative_physical_stats'?v==='-1'?'Attack < Defense':v==='0'?'Attack = Defense':v==='1'?'Attack > Defense':v:k==='known_move_type_id'||k==='party_type_id'?typeNames[Number(v)]||v:maps[k]?.get(v)||v;conditions.push(label+': '+value);}
  return {id:row.id,species:species.get(row.evolved_species_id)||'Species '+row.evolved_species_id,version:maps.version_group_id.get(row.version_group_id)||'Source version '+row.version_group_id,conditions};
 });
}
