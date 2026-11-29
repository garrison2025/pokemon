import {creatures as fixtures,stats} from './fixtures';
export {stats};
export type Creature={id:number;name:string;generation:number;types:string[];stats:number[];stage:string;rarity:string;ability:string;abilities?:{name:string;hidden:boolean}[];heightDm?:number;weightHg?:number;evolvesFrom?:number|null;speciesId?:number;isDefault?:boolean;category?:string;regional?:string|null;battleOnly?:boolean;eggGroups?:string[];genderRate?:number;hatchCounter?:number|null;identifier?:string};
type LocalCatalog={schema:number;pin:string;records:Creature[]};
export const browserCatalogStorage='atlas:catalog:v2:de6760be38b6';
const knownTypes=new Set(['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy']);
export function validSnapshot(x:unknown):x is LocalCatalog{if(!x||typeof x!=='object')return false;const v=x as LocalCatalog;if(v.schema!==2||v.pin!=='de6760be38b60a3024f1d9054330ff265f0dc619'||!Array.isArray(v.records)||v.records.length!==1351)return false;return new Set(v.records.map(r=>r?.id)).size===1351&&v.records.filter(r=>r?.isDefault===true).length===1025&&v.records.every(r=>r&&Number.isInteger(r.id)&&r.id>0&&typeof r.name==='string'&&r.name.length<=200&&Number.isInteger(r.generation)&&r.generation>=1&&r.generation<=9&&Array.isArray(r.types)&&r.types.length>=1&&r.types.length<=2&&new Set(r.types).size===r.types.length&&r.types.every(t=>knownTypes.has(t))&&Array.isArray(r.stats)&&r.stats.length===6&&r.stats.every(n=>Number.isInteger(n)&&n>=1&&n<=255)&&typeof r.stage==='string'&&typeof r.rarity==='string'&&typeof r.ability==='string'&&Array.isArray(r.abilities)&&r.abilities.every(a=>a&&typeof a.name==='string'&&typeof a.hidden==='boolean')&&Array.isArray(r.eggGroups)&&r.eggGroups.every(e=>typeof e==='string')&&typeof r.isDefault==='boolean'&&typeof r.category==='string'&&(r.hatchCounter===undefined||r.hatchCounter===null||Number.isInteger(r.hatchCounter)&&r.hatchCounter>=0&&r.hatchCounter<=1000));}
function readBrowserCatalog(){if(typeof window==='undefined')return undefined;try{const text=localStorage.getItem(browserCatalogStorage);if(!text||text.length>2500000)return undefined;const data:unknown=JSON.parse(text);return validSnapshot(data)?data:undefined;}catch{return undefined;}}
const local=import.meta.glob('./local-catalog.json',{eager:true,import:'default'}) as Record<string,LocalCatalog>;
const devSnapshot=import.meta.env.DEV?local['./local-catalog.json']:undefined;
export const browserCatalog=readBrowserCatalog();
const snapshot=devSnapshot||browserCatalog;
export const realCatalog=!!snapshot;
export const catalogKey=realCatalog?'local-v2-'+snapshot!.pin.slice(0,12):'fixture-v1';
export const creatures:Creature[]=snapshot?.records??fixtures;
