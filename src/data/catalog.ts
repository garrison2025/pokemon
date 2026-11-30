import {validSnapshot} from './catalog-validation';
export {validSnapshot} from './catalog-validation';
import {siteBrand} from '../config/site-brand.mjs';
import {coverage,pin,catalogVersion,compatibleCatalogKeys} from './catalog-version.mjs';
import {pruneCatalogCaches,readMigratedToolValue} from '../lib/catalog-continuity.mjs';
import {creatures as fixtures,stats} from './fixtures';
export {stats};
export type Creature={id:number;name:string;generation:number;types:string[];stats:number[];stage:string;rarity:string;ability:string;abilities?:{name:string;hidden:boolean}[];heightDm?:number;weightHg?:number;evolvesFrom?:number|null;speciesId?:number;isDefault?:boolean;category?:string;regional?:string|null;battleOnly?:boolean;eggGroups?:string[];genderRate?:number;hatchCounter?:number|null;identifier?:string;dexVersions?:string[];pastStats?:{through:number;stat:number;value:number}[]};
type LocalCatalog={schema:number;pin:string;records:Creature[]};
export const browserCatalogStorage='atlas:catalog:v2.1:'+pin.slice(0,12);
// Only a versioned path embedded by the controlled static-review assembler is accepted.
export function staticCatalogPath(){
 if(typeof document==='undefined')return null;
 const value=document.querySelector<HTMLMetaElement>('meta[name="atlas-static-catalog"]')?.content||'';
 return new RegExp('^/data/pokemon-catalog-v2-'+pin.slice(0,12)+'-[a-f0-9]{64}\\.json$').test(value)?value:null;
}
// The owner's existing noindex Pages preview uses the public source in the browser, never a redistributed media pack.
export function hostedPreviewCatalog(){return typeof location!=='undefined'&&location.origin===siteBrand.previewOrigin;}
// Main-domain preview can use factual browser-local data without extending external artwork permission.
export function hostedAutoCatalog(){return typeof location!=='undefined'&&(location.origin===siteBrand.confirmedOrigin||location.origin===siteBrand.previewOrigin);}
export function activeCatalogStorage(){const path=staticCatalogPath();return path?'atlas:static-catalog:'+path.split('-').at(-1)!.slice(0,-5):browserCatalogStorage;}
let demoInPage=false;
export function catalogRead(key:string){if(typeof window==='undefined')return null;for(const type of ['localStorage','sessionStorage'] as const){try{const value=window[type].getItem(key);if(value!==null)return value;}catch{}}return null;}
export function catalogWrite(key:string,value:string){for(const type of ['localStorage','sessionStorage'] as const){try{window[type].setItem(key,value);if(type==='localStorage'){try{sessionStorage.removeItem(key);}catch{}}else{try{localStorage.removeItem(key);}catch{}}return type;}catch{}}return null;}
export function catalogRemove(key:string){for(const type of ['localStorage','sessionStorage'] as const)try{window[type].removeItem(key);}catch{}}
export function chooseDemo(){demoInPage=true;catalogWrite('atlas:demo-choice','true');}
export function demoChosen(){return demoInPage||catalogRead('atlas:demo-choice')==='true';}
export async function downloadStaticCatalog(path:string){
 if(path!==staticCatalogPath())throw Error('Invalid static catalog URL');
 const r=await fetch(path,{credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error('Static catalog HTTP '+r.status);
 const bytes=await r.arrayBuffer();
 if(bytes.byteLength>2500000)throw Error('Static catalog exceeds budget');
 const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(!path.endsWith('-'+actual+'.json'))throw Error('Static catalog checksum mismatch');
 const text=new TextDecoder().decode(bytes);
 if(!validSnapshot(JSON.parse(text)))throw Error('Unexpected static catalog schema');
 return text;
}
function readBrowserCatalog(){if(typeof window==='undefined')return undefined;try{if(demoChosen())return undefined;const text=catalogRead(activeCatalogStorage());if(!text||text.length>2500000)return undefined;const data:unknown=JSON.parse(text);return validSnapshot(data)?data:undefined;}catch{return undefined;}}
const local=import.meta.glob('./local-catalog.json',{eager:true,import:'default'}) as Record<string,LocalCatalog>;
const devSnapshot=import.meta.env.DEV?local['./local-catalog.json']:undefined;
export const browserCatalog=readBrowserCatalog();
const snapshot=devSnapshot||browserCatalog;
export const realCatalog=!!snapshot;
export const catalogKey=realCatalog?catalogVersion:'fixture-v1';
export function acceptsCatalog(value:string|null){return value===catalogKey||realCatalog&&value!==null&&compatibleCatalogKeys.includes(value);}
export function knownRealCatalog(value:string|null){return value===catalogVersion||value!==null&&compatibleCatalogKeys.includes(value);}
export function toolStorageKey(tool:string){return 'atlas:v1:'+tool+(realCatalog?':real':'');}
export function readToolStorage(key:string,tool:string){return realCatalog?readMigratedToolValue(key,tool,[catalogVersion,...compatibleCatalogKeys],catalogRead,catalogWrite):catalogRead(key);}
export function cleanCatalogCaches(){if(typeof window==='undefined')return;for(const type of ['localStorage','sessionStorage'] as const)try{pruneCatalogCaches(window[type],activeCatalogStorage());}catch{}}
if(browserCatalog)cleanCatalogCaches();
export const creatures:Creature[]=snapshot?.records??fixtures;
