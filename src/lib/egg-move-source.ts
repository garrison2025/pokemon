import {csv,pin} from '../data/catalog-source.mjs';
type Row=Record<string,string>;
type EggRecord=[number,number,number];
export type EggSnapshot={schema:1;pin:string;versions:Record<string,string>;moves:Record<string,string>;rows:EggRecord[]};
const apiPin='c0b639fa76e4a17054cacbac47f2e6b3ca0e9505';
const positive=(n:unknown):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>0;
const digest=async(bytes:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
export function normalizeEggMoves(text:string,versionRows:Row[],moveRows:Row[],names:Row[],allowed:Set<number>):EggSnapshot{
 const versions=Object.fromEntries(versionRows.map(r=>[r.id,r.identifier]));
 const moves=Object.fromEntries(moveRows.map(r=>[r.id,r.identifier]));
 for(const r of names)if(r.local_language_id==='9'&&Object.hasOwn(moves,r.move_id))moves[r.move_id]=r.name;
 const rows:EggRecord[]=[],seen=new Set<string>();
 // This large upstream file consists exclusively of numeric columns. Avoid materializing
 // millions of objects and discard non-egg rows before building the compact index.
 const lines=text.trimEnd().split(/\r?\n/),header=lines.shift()?.split(',')||[];
 const required=['pokemon_id','version_group_id','move_id','pokemon_move_method_id'];
 const [p,v,m,method]=required.map(k=>header.indexOf(k));
 if([p,v,m,method].some(i=>i<0))throw Error('Invalid move source header');
 for(const line of lines){const x=line.split(',');if(x.length!==header.length)throw Error('Malformed move source row');if(x[method]!=='2')continue;
  const id=Number(x[p]),version=Number(x[v]),move=Number(x[m]);if(!positive(id)||!positive(version)||!positive(move)||!versions[version]||!moves[move])throw Error('Unknown egg move reference');
  if(!allowed.has(id))continue;const k=id+':'+version+':'+move;if(!seen.has(k)){rows.push([id,version,move]);seen.add(k);}
 }
 rows.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
 const usedVersions=new Set(rows.map(r=>String(r[1]))),usedMoves=new Set(rows.map(r=>String(r[2])));
 return {schema:1,pin,versions:Object.fromEntries(Object.entries(versions).filter(([k])=>usedVersions.has(k))),moves:Object.fromEntries(Object.entries(moves).filter(([k])=>usedMoves.has(k))),rows};
}
export function validEggSnapshot(raw:unknown):raw is EggSnapshot{
 if(!raw||typeof raw!=='object')return false;const s=raw as EggSnapshot;
 if(s.schema!==1||s.pin!==pin||!s.versions||!s.moves||!Array.isArray(s.rows)||!s.rows.length||s.rows.length>200000)return false;
 const seen=new Set<string>();return s.rows.every(r=>{if(!Array.isArray(r)||r.length!==3||!r.every(positive)||typeof s.versions[r[1]]!=='string'||typeof s.moves[r[2]]!=='string')return false;const k=r.join(':');if(seen.has(k))return false;seen.add(k);return true;});
}
export function eggMovesFor(s:EggSnapshot,id:number){const groups:Record<string,string[]>={};for(const [pid,version,move] of s.rows){if(pid!==id)continue;const name=s.versions[version];(groups[name]??=[]).push(s.moves[move]);}for(const g of Object.values(groups))g.sort((a,b)=>a.localeCompare(b,'en'));return groups;}
export async function loadEggSource(allowed:Set<number>,includeLearnsets=false){
 const files=['pokemon_moves','version_groups','moves','move_names','pokemon_move_methods'];
 const manifest:Record<string,{url:string;sha256:string;bytes:number}>={},texts:Record<string,string>={};
 for(const name of files){const url='https://raw.githubusercontent.com/PokeAPI/pokeapi/'+pin+'/data/v2/csv/'+name+'.csv';const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error(name+' HTTP '+r.status);
 const bytes=await r.arrayBuffer();if(bytes.byteLength>16000000)throw Error('Move source exceeds budget');manifest[name]={url,sha256:await digest(bytes),bytes:bytes.byteLength};texts[name]=new TextDecoder().decode(bytes);}
 if(!csv(texts.pokemon_move_methods).some(r=>r.id==='2'&&r.identifier==='egg'))throw Error('Egg method changed');
 const snapshot=normalizeEggMoves(texts.pokemon_moves,csv(texts.version_groups),csv(texts.moves),csv(texts.move_names),allowed);
 if(!validEggSnapshot(snapshot)||snapshot.rows.length<1000)throw Error('Unexpected egg move coverage');
 return {snapshot,manifest,learnsets:includeLearnsets?normalizeLearnsets(texts.pokemon_moves,csv(texts.version_groups),csv(texts.moves),csv(texts.move_names),csv(texts.pokemon_move_methods),allowed):undefined};
}
let staticData:Promise<EggSnapshot>|undefined;
const perSpecies=new Map<number,Promise<Record<string,string[]>>>();
async function readStatic(path:string){
 if(!/^\/data\/pokemon-egg-moves-v1-de6760be38b6-[a-f0-9]{64}\.json$/.test(path))throw Error('Invalid egg move snapshot URL');
 const r=await fetch(path,{credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Egg move snapshot HTTP '+r.status);
 const bytes=await r.arrayBuffer();if(bytes.byteLength>4000000||!path.endsWith('-'+await digest(bytes)+'.json'))throw Error('Egg move snapshot size or checksum mismatch');
 const data:unknown=JSON.parse(new TextDecoder().decode(bytes));if(!validEggSnapshot(data))throw Error('Invalid egg move snapshot schema');return data;
}
async function readSpecies(id:number,identifier:string){
 const url='https://raw.githubusercontent.com/PokeAPI/api-data/'+apiPin+'/data/api/v2/pokemon/'+id+'/index.json';
 const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Species move source HTTP '+r.status);
 const bytes=await r.arrayBuffer();if(bytes.byteLength>4000000)throw Error('Species move source exceeds budget');
 const data=JSON.parse(new TextDecoder().decode(bytes));if(data.id!==id||data.name!==identifier||!Array.isArray(data.moves))throw Error('Species move source does not match selected form');
 const groups:Record<string,string[]>={};
 for(const m of data.moves){if(typeof m.move?.name!=='string'||!/^[a-z0-9-]+$/.test(m.move.name)||!Array.isArray(m.version_group_details))throw Error('Invalid move source entry');
 for(const v of m.version_group_details){if(v.move_learn_method?.name!=='egg')continue;const version=v.version_group?.name;if(typeof version!=='string'||!/^[a-z0-9-]+$/.test(version))throw Error('Invalid version group');(groups[version]??=[]).push(m.move.name);}}
 for(const version of Object.keys(groups))groups[version]=[...new Set(groups[version])].sort();
 return groups;
}
export async function getEggMoves(id:number,identifier:string){
 if(!positive(id)||!identifier)throw Error('Load real game data first');
 const marker=document.querySelector<HTMLMetaElement>('meta[name="atlas-static-egg-moves"]');
 if(marker){staticData??=readStatic(marker.content).catch(e=>{staticData=undefined;throw e;});return {groups:eggMovesFor(await staticData,id),source:'Pinned PokéAPI CSV · '+pin.slice(0,12)};}
 if(document.querySelector('meta[name="atlas-release-profile"][content="public"]'))throw Error('Versioned egg move snapshot unavailable');
 if(!perSpecies.has(id))perSpecies.set(id,readSpecies(id,identifier).catch(e=>{perSpecies.delete(id);throw e;}));
 return {groups:await perSpecies.get(id)!,source:'Pinned PokéAPI/api-data · '+apiPin.slice(0,12)+' · source identifiers'};
}

export type LearnRow=[string,string,string,number];
export function normalizeLearnsets(text:string,versionRows:Row[],moveRows:Row[],names:Row[],methodRows:Row[],allowed:Set<number>){
 const versions=Object.fromEntries(versionRows.map(r=>[r.id,r.identifier])),moves=Object.fromEntries(moveRows.map(r=>[r.id,r.identifier])),methods=Object.fromEntries(methodRows.map(r=>[r.id,r.identifier]));
 for(const r of names)if(r.local_language_id==='9'&&Object.hasOwn(moves,r.move_id))moves[r.move_id]=r.name;
 const map=new Map<number,LearnRow[]>(),seen=new Set<string>();for(const id of allowed)map.set(id,[]);
 const lines=text.trimEnd().split(/\r?\n/),header=lines.shift()?.split(',')||[];
 const [p,v,m,t,l]=['pokemon_id','version_group_id','move_id','pokemon_move_method_id','level'].map(k=>header.indexOf(k));if([p,v,m,t,l].some(i=>i<0))throw Error('Invalid learnset source header');
 for(const line of lines){const x=line.split(',');if(x.length!==header.length)throw Error('Malformed learnset row');const id=Number(x[p]);if(!allowed.has(id))continue;const version=versions[x[v]],move=moves[x[m]],method=methods[x[t]],level=Number(x[l]);if(!version||!move||!method||!Number.isInteger(level)||level<0||level>100)throw Error('Invalid learnset reference');const k=[id,x[v],x[m],x[t],level].join(':');if(seen.has(k))continue;seen.add(k);map.get(id)!.push([version,method,move,level]);}
 return map;
}
const validLearnRows=(rows:unknown):rows is LearnRow[]=>Array.isArray(rows)&&rows.length<=50000&&rows.every(r=>Array.isArray(r)&&r.length===4&&typeof r[0]==='string'&&/^[a-z0-9-]+$/.test(r[0])&&typeof r[1]==='string'&&/^[a-z0-9-]+$/.test(r[1])&&typeof r[2]==='string'&&r[2].length>0&&r[2].length<150&&Number.isInteger(r[3])&&r[3]>=0&&r[3]<=100);
async function readLearnJson(path:string,pattern:RegExp){if(!pattern.test(path))throw Error('Invalid learnset snapshot path');const r=await fetch(path,{credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Learnset HTTP '+r.status);const bytes=await r.arrayBuffer();if(bytes.byteLength>2000000||!path.endsWith('-'+await digest(bytes)+'.json'))throw Error('Learnset size or checksum mismatch');return JSON.parse(new TextDecoder().decode(bytes));}
let learnIndex:Promise<Record<string,string>>|undefined;
const learnCache=new Map<number,Promise<LearnRow[]>>();
async function readLearnIndex(path:string){const data=await readLearnJson(path,/^\/data\/pokemon-learnset-index-v1-de6760be38b6-[a-f0-9]{64}\.json$/);if(data.schema!==1||data.pin!==pin||!data.files||typeof data.files!=='object'||Object.keys(data.files).length!==1351)throw Error('Invalid learnset index');return data.files as Record<string,string>;}
async function readLearnForm(id:number,identifier:string,marker:string|null){
 if(marker){learnIndex??=readLearnIndex(marker).catch(e=>{learnIndex=undefined;throw e;});const path=(await learnIndex)[String(id)];if(!path||!path.startsWith('/data/pokemon-learnset-'+id+'-'))throw Error('No matching form shard');const data=await readLearnJson(path,/^\/data\/pokemon-learnset-[1-9]\d{0,5}-[a-f0-9]{64}\.json$/);if(data.schema!==1||data.pin!==pin||data.id!==id||!validLearnRows(data.rows))throw Error('Invalid form learnset');return data.rows;}
 if(document.querySelector('meta[name="atlas-release-profile"][content="public"]'))throw Error('Versioned learnset snapshot unavailable');
 const r=await fetch('https://raw.githubusercontent.com/PokeAPI/api-data/'+apiPin+'/data/api/v2/pokemon/'+id+'/index.json',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Form source HTTP '+r.status);const bytes=await r.arrayBuffer();if(bytes.byteLength>4000000)throw Error('Form source exceeds budget');const data=JSON.parse(new TextDecoder().decode(bytes));if(data.id!==id||data.name!==identifier||!Array.isArray(data.moves))throw Error('Form source identity mismatch');
 const rows:LearnRow[]=[];for(const m of data.moves){if(typeof m.move?.name!=='string'||!Array.isArray(m.version_group_details))throw Error('Invalid source move');for(const v of m.version_group_details)rows.push([v.version_group?.name,v.move_learn_method?.name,m.move.name,v.level_learned_at]);}
 if(!validLearnRows(rows))throw Error('Invalid form source rows');return rows;
}
export async function getLearnset(id:number,identifier:string){if(!positive(id)||!identifier)throw Error('Load game data first');const marker=document.querySelector<HTMLMetaElement>('meta[name="atlas-static-learnsets"]')?.content||null;if(!learnCache.has(id))learnCache.set(id,readLearnForm(id,identifier,marker).catch(e=>{learnCache.delete(id);throw e;}));return {rows:await learnCache.get(id)!,source:marker?'Pinned PokéAPI CSV · '+pin.slice(0,12):'Pinned PokéAPI/api-data · '+apiPin.slice(0,12)+' · source identifiers'};}
