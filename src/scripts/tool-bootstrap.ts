import './tool-shell';
import './workspace-ui';
import {preconnectCatalogSource} from '../data/catalog-connection';
// Initial hosted hydration without a second HTML navigation. Do not import
// catalog.ts until the catalog (or explicit demo choice) is available.
import {siteBrand} from '../config/site-brand.mjs';
import {needsAutoCatalog} from '../config/catalog-load-policy.mjs';
import {pin,catalogVersion,compatibleCatalogKeys} from '../data/catalog-version.mjs';
const key='atlas:catalog:v2.1:'+pin.slice(0,12);
const read=(k:string)=>{for(const name of ['localStorage','sessionStorage'] as const)try{const value=window[name].getItem(k);if(value!==null)return value;}catch{}return null;};
const store=(k:string,v:string)=>{for(const name of ['localStorage','sessionStorage'] as const)try{window[name].setItem(k,v);return true;}catch{}return false;};
const main=document.querySelector<HTMLElement>('main[data-tool]');
const id=main?.dataset.tool||'';
const q=new URLSearchParams(location.search),shared=q.get('catalog');
const hosted=location.origin===siteBrand.confirmedOrigin||location.origin===siteBrand.previewOrigin;
const cold=hosted&&!document.querySelector('meta[name="atlas-static-catalog"]')&&!read(key)&&read('atlas:demo-choice')!=='true'&&shared!=='fixture-v1'&&needsAutoCatalog(id,shared===catalogVersion||shared!==null&&compatibleCatalogKeys.includes(shared));
async function start(){
 if(cold){
  preconnectCatalogSource();
  const form=document.querySelector<HTMLFormElement>('#tool-form'),load=document.querySelector<HTMLButtonElement>('#load-catalog'),demo=document.querySelector<HTMLButtonElement>('#clear-catalog'),status=document.querySelector<HTMLElement>('#catalog-status'),mode=document.querySelector<HTMLElement>('#catalog-mode'),help=document.querySelector<HTMLElement>('#catalog-help');
  const abort=new AbortController();let optedOut=false;const msg=(s:string)=>{if(status)status.textContent=s;};
  const block=(e:Event)=>{e.preventDefault();e.stopImmediatePropagation();msg('Real game data is preparing. You can choose demo or wait for the real catalog.');};
  const choose=()=>{optedOut=true;store('atlas:demo-choice','true');abort.abort();};
  form?.addEventListener('submit',block,true);demo?.addEventListener('click',choose);if(demo)demo.hidden=false;if(load){load.disabled=true;load.hidden=true;load.textContent='Loading game data…';}if(mode)mode.textContent='Preparing real Pokémon data';if(help)help.textContent='First visit only · Saved on this device';msg('Preparing source files…');
  try{
   const {loadBrowserCatalog}=await import('../data/catalog-browser-loader');
   const text=await Promise.race([loadBrowserCatalog((n,total)=>{if(!optedOut)msg('Prepared '+n+' of '+total+' source items…');},abort.signal),new Promise<string>((_,reject)=>abort.signal.addEventListener('abort',()=>reject(Error('Demo selected')),{once:true}))]);
   if(!optedOut&&!store(key,text))throw Error('Browser storage unavailable; use demo or manual tools');
   if(!optedOut)msg('Game data ready.');
  }catch(e){
   // Do not automatically start a second full download on a failed first visit.
   if(main)main.dataset.catalogStartupFailed='true';
   msg(optedOut?'Demo selected.':'Could not load game data. Retry or choose demo.');
  }finally{form?.removeEventListener('submit',block,true);demo?.removeEventListener('click',choose);if(load){load.disabled=false;load.hidden=false;load.textContent='Load real Pokémon data';}}
 }
 await import('./client');
 for(const button of document.querySelectorAll<HTMLButtonElement>('[data-init-submit]'))button.disabled=false;
 if(main)main.dataset.toolReady='true';
 document.dispatchEvent(new Event('atlas:tool-ready'));
}
void start().catch(e=>{console.error('Tool initialization failed',e);const status=document.querySelector('#catalog-status');if(status)status.textContent='Tool could not start. Reload this page to retry.';});
