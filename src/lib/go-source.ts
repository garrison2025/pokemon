import type {GoStats} from './go-engine';
type Row=Record<string,unknown>;
export type GoRecord={key:string;id:number;name:string;form:string;stats:GoStats};
export type GoBranch={to:string;candy:number|null;conditions:string[]};
export type GoData={records:GoRecord[];branches:Record<string,GoBranch[]>;loadedAt:string;modified:string[];hashes:string[];omitted:number};
const base='https://pogoapi.net/api/v1/';
const cacheKey='atlas:go:v1';
const id=(v:unknown)=>Number(v);
const form=(v:unknown)=>typeof v==='string'&&v.trim()?v:'Normal';
const key=(r:Row)=>id(r.pokemon_id)+':'+form(r.form);
const isRow=(x:unknown):x is Row=>!!x&&typeof x==='object'&&!Array.isArray(x);
const validStats=(s:unknown):s is GoStats=>Array.isArray(s)&&s.length===3&&s.every(v=>Number.isInteger(v)&&v>=1&&v<=999);
const valid=(x:unknown):x is GoData=>{if(!isRow(x)||!Array.isArray(x.records)||x.records.length<100||!isRow(x.branches)||typeof x.loadedAt!=='string'||!Array.isArray(x.hashes)||!Array.isArray(x.modified)||typeof x.omitted!=='number')return false;const r=x.records as unknown[];if(!r.every(v=>isRow(v)&&typeof v.key==='string'&&typeof v.name==='string'&&typeof v.form==='string'&&Number.isInteger(v.id)&&validStats(v.stats)))return false;const keys=new Set(r.map(v=>(v as GoRecord).key));return keys.size===r.length&&Object.entries(x.branches).every(([k,bs])=>keys.has(k)&&Array.isArray(bs)&&bs.every(b=>isRow(b)&&typeof b.to==='string'&&keys.has(b.to)&&(b.candy===null||Number.isInteger(b.candy))&&Array.isArray(b.conditions)&&b.conditions.every(c=>typeof c==='string')));};
export function clearGo(){try{sessionStorage.removeItem(cacheKey)}catch{}}
export async function loadGo(force=false):Promise<GoData>{
 if(!force){try{const raw=sessionStorage.getItem(cacheKey);if(raw){const value:unknown=JSON.parse(raw);if(valid(value)&&Number.isFinite(Date.parse(value.loadedAt))&&Date.now()-Date.parse(value.loadedAt)>=0&&Date.now()-Date.parse(value.loadedAt)<86400000)return value}}catch{}}
 const responses=await Promise.all(['pokemon_stats.json','pokemon_evolutions.json'].map(async filename=>{const res=await fetch(base+filename,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});if(!res.ok)throw Error(filename+' HTTP '+res.status);const limit=4000000;const length=Number(res.headers.get('content-length')||0);if(length>limit)throw Error(filename+' exceeds download budget');const reader=res.body?.getReader();if(!reader)throw Error('Missing GO response body');const chunks:Uint8Array[]=[];let size=0;try{while(true){const next=await reader.read();if(next.done)break;size+=next.value.length;if(size>limit){await reader.cancel();throw Error(filename+' exceeds download budget');}chunks.push(next.value);}}finally{reader.releaseLock();}const bytes=new Uint8Array(size);let offset=0;for(const part of chunks){bytes.set(part,offset);offset+=part.length;}const data:unknown=JSON.parse(new TextDecoder().decode(bytes));if(!Array.isArray(data))throw Error('Unexpected '+filename+' response');return {data,modified:res.headers.get('last-modified')||'Not supplied',hash:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')};}));
 const result=normalizeGo(responses[0].data,responses[1].data,responses.map(r=>r.modified),responses.map(r=>r.hash));
 try{sessionStorage.setItem(cacheKey,JSON.stringify(result))}catch{}return result;
}

// Shared by the browser and maintenance audit; do not maintain a second parser.
export function normalizeGo(statsRows:unknown[],evolutionRows:unknown[],modified:string[]=[],hashes:string[]=[]):GoData{
 const records=new Map<string,GoRecord>();let omitted=0;
 for(const r of statsRows){if(!isRow(r))throw Error('Invalid stats row');const s=[id(r.base_attack),id(r.base_defense),id(r.base_stamina)];const k=key(r);if(!Number.isInteger(id(r.pokemon_id))||id(r.pokemon_id)<1||typeof r.pokemon_name!=='string'||!r.pokemon_name.trim()||!validStats(s)){omitted++;continue;}if(records.has(k)){const prev=records.get(k)!;if(JSON.stringify(prev.stats)!==JSON.stringify(s))throw Error('Conflicting GO stats: '+k);continue;}records.set(k,{key:k,id:id(r.pokemon_id),name:r.pokemon_name,form:form(r.form),stats:s});}
 const branches:Record<string,GoBranch[]>=Object.create(null);
 for(const r of evolutionRows){if(!isRow(r)||!Array.isArray(r.evolutions))throw Error('Invalid evolution row');const from=key(r);if(!records.has(from)){omitted+=r.evolutions.length;continue;}for(const e of r.evolutions){if(!isRow(e))continue;const to=key(e);if(!records.has(to)){omitted++;continue;}const candy=e.candy_required===undefined||e.candy_required===null?null:id(e.candy_required);const conditions=Object.entries(e).filter(([k,v])=>!['pokemon_id','pokemon_name','form','candy_required'].includes(k)&&v!==null&&v!==false&&v!=='').map(([k,v])=>k.replaceAll('_',' ')+': '+(typeof v==='object'?JSON.stringify(v):String(v)));(branches[from]??=[]).push({to,candy:candy!==null&&Number.isInteger(candy)&&candy>=0?candy:null,conditions});}}
 const result:GoData={records:[...records.values()].sort((a,b)=>a.id-b.id||a.form.localeCompare(b.form)),branches,loadedAt:new Date().toISOString(),modified,hashes,omitted};
 if(!valid(result)||!branches['1:Normal']?.some(x=>x.to==='2:Normal'))throw Error('GO dataset failed schema/known evolution checks.');
 return result;
}
