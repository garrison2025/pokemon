import {coverage} from '../data/catalog-version.mjs';
import {preconnectCatalogSource} from '../data/catalog-connection';
import {needsAutoCatalog,requiresCatalogForMode} from '../config/catalog-load-policy.mjs';
import {knownRealCatalog} from '../data/catalog';
import {siteBrand} from '../config/site-brand.mjs';
import {browserCatalog,realCatalog,creatures,browserCatalogStorage,staticCatalogPath,activeCatalogStorage,demoChosen,downloadStaticCatalog,catalogWrite,catalogRemove,chooseDemo,hostedPreviewCatalog,hostedAutoCatalog,cleanCatalogCaches} from '../data/catalog';
import {historicalBaseStat} from '../lib/competitor-core';
import {fields} from '../config/fields';
const main=document.querySelector<HTMLElement>('main[data-tool]');
const id=main?.dataset.tool||'';
const form=document.querySelector<HTMLFormElement>('#tool-form');
const load=document.querySelector<HTMLButtonElement>('#load-catalog');
const clear=document.querySelector<HTMLButtonElement>('#clear-catalog');
const status=document.querySelector<HTMLElement>('#catalog-status');
const mode=document.querySelector<HTMLElement>('#catalog-mode');
const help=document.querySelector<HTMLElement>('#catalog-help');
const msg=(s:string)=>{if(status)status.textContent=s;};
function options(select:HTMLSelectElement,values:string[],value?:string){select.replaceChildren(...values.map((v,i)=>{const o=new Option(v,v,value?v===value:i===0,value?v===value:i===0);return o}));}
if(browserCatalog&&form){
 for(const f of fields[id]||[]){
  let el=document.getElementById(f.name);
  if(!el&&f.kind==='select'){
   const wrapper=document.createElement('div');wrapper.className='field wide';
   if(id==='G01')wrapper.dataset.advanced='true';
   const label=document.createElement('label');label.htmlFor=f.name;label.textContent=f.label;
   const s=document.createElement('select');s.name=f.name;s.id=f.name;wrapper.append(label,s);form.querySelector('.fields')?.prepend(wrapper);el=s;
  }
  if(el instanceof HTMLSelectElement&&f.options)options(el,f.options,f.value);
  else if(el instanceof HTMLInputElement&&f.kind==='number'&&f.max!==undefined)el.max=String(f.max);
  else if(el instanceof HTMLTextAreaElement&&f.value!==undefined){el.defaultValue=f.value;el.value=f.value;}
  else if(f.name==='creatures'&&el&&f.options){const legend=el.querySelector('legend');el.replaceChildren();if(legend)el.append(legend);for(const value of f.options){const label=document.createElement('label');label.className='option-chip';const input=document.createElement('input');input.type='checkbox';input.name=f.name;input.value=value;input.defaultChecked=f.value?.split('|').includes(value)||false;const span=document.createElement('span');span.textContent=value;label.append(input,span);el.append(label);}}
 }
 const disclosure=document.querySelector('#catalog-disclosure');
 if(disclosure){disclosure.replaceChildren();const span=document.createElement('span');span.textContent='Local game data · No official artwork · Review mode';const sourceLink=document.createElement('a');sourceLink.href='/credits/';sourceLink.textContent='Data sources & license ↗';disclosure.append(span,sourceLink);}
 const fine=document.querySelector('.settings-panel .fine');if(fine)fine.textContent='Game records are loaded locally. Species data and rules are not version-specific unless explicitly noted.';
 const limit=document.querySelector('.guide-panel');if(limit){const para=Array.from(limit.querySelectorAll('p')).find(x=>x.textContent?.includes('Development fixture v0.1.0'));if(para){para.textContent='Local PokéAPI catalog; default and alternate varieties, no official artwork or audio. Calculation rules still require game-version validation. ';const a=document.createElement('a');a.href='/credits/';a.textContent='Data and credits';para.append(a);}}
}
if(realCatalog){msg('Game data ready.');const label=document.querySelector('#eligible-label');if(label)label.textContent='local varieties';if(mode)mode.textContent=creatures.length.toLocaleString('en-US')+' local game records';if(help)help.textContent=''+coverage.defaultSpecies.toLocaleString('en-US')+' default species + '+coverage.alternateVarieties+' alternate varieties · pinned PokéAPI source · no official artwork';if(load)load.hidden=true;if(clear)clear.hidden=!browserCatalog;}
else{if(mode)mode.textContent='Demo · 12 fictional creatures (not Pokémon)';if(help)help.textContent='Recommended: load '+coverage.defaultSpecies.toLocaleString('en-US')+' real species and '+coverage.alternateVarieties+' alternate varieties once. The game catalog becomes the default on this browser until you switch back to demo.';if(clear)clear.hidden=true;}
const staticPath=staticCatalogPath();
const publicRelease=document.querySelector<HTMLMetaElement>('meta[name="atlas-release-profile"]')?.content==='public';
const hosted=hostedAutoCatalog()&&!staticPath;
const sharedDemo=new URLSearchParams(location.search).get('catalog')==='fixture-v1';
const autoStatic=!!staticPath&&!realCatalog&&!demoChosen()&&!sharedDemo;
const autoHosted=hosted&&!realCatalog&&!demoChosen()&&!sharedDemo&&main?.dataset.catalogStartupFailed!=='true'&&needsAutoCatalog(id,knownRealCatalog(new URLSearchParams(location.search).get('catalog')));
const optionalHosted=hosted&&!realCatalog&&!demoChosen()&&!sharedDemo&&!autoHosted&&main?.dataset.catalogStartupFailed!=='true';
if(hosted){
 const note=document.querySelector('.catalog-source-note p');if(note)note.textContent='Species-based tools automatically load pinned game data; other tools load it only on request. Original stat profiles replace official artwork. Choose demo to opt out.';
}
if(hostedPreviewCatalog()&&siteBrand.confirmedOrigin){
 const anchor=document.querySelector('#catalog-disclosure');
 if(anchor){
  const target=new URL(siteBrand.confirmedOrigin);target.pathname=location.pathname;target.search=location.search;target.hash=location.hash;
  const note=document.createElement('p');note.id='legacy-origin-notice';note.className='fine';
  const link=document.createElement('a');link.id='legacy-domain-link';link.href=target.href;link.textContent='Open this tool on critterslate.com';
  note.append(link,document.createTextNode(' · Saved history stays on this domain. Export or copy important results before switching.'));anchor.after(note);
 }
}
if(hosted&&!realCatalog){if(help)help.textContent=autoHosted?'Loading real game data from the pinned community source. Choose demo to cancel.':optionalHosted?'Basic tools are ready now. Load game data only for species-based features.':'Demo selected or shared demo link. Real data is available on request.';if(mode&&optionalHosted)mode.textContent='Ready · optional Pokémon catalog';if(clear)clear.hidden=!autoHosted;if(load)load.textContent='Load real Pokémon data';}
let loadingCatalog=false;
if(staticPath){
 if(publicRelease&&realCatalog){const disclosure=document.querySelector('#catalog-disclosure span:not(.preview-dot)');if(disclosure)disclosure.textContent='Versioned game data · No official artwork';}
 if(help)help.textContent=realCatalog?'Versioned same-origin snapshot · reviewed media only if supplied':autoStatic?'Loading real game data automatically from this site.':'Demo selected. Load the same-origin catalog to use real Pokémon.';
 if(load)load.textContent='Load real Pokémon data';
 const note=document.querySelector('.catalog-source-note p');
 if(note)note.textContent=(publicRelease?'This website':'This isolated review build')+' serves a versioned, checksum-verified game-data snapshot from its own origin. The core catalog makes no third-party requests. Evolution conditions are also served from this origin when requested. The optional GO source still uses an external request. No official artwork or sounds are included.';
}
async function activateCatalog(automatic=false){
 if(!load||loadingCatalog)return;
 loadingCatalog=true;load.disabled=true;load.textContent='Loading game data…';if(clear)clear.hidden=false;
 msg(staticPath?'Loading verified local snapshot…':'Loading source files…');
 try{
  let text:string;
  if(staticPath){text=await downloadStaticCatalog(staticPath);}
  else{preconnectCatalogSource();const {loadBrowserCatalog}=await import('../data/catalog-browser-loader');text=await loadBrowserCatalog((n,total)=>msg('Prepared '+n+' of '+total+' source items…'));}
  if(automatic&&demoChosen()){msg('Demo selected. Real game data remains available.');return;}
  const storage=catalogWrite(activeCatalogStorage(),text);if(!storage)throw Error('Browser storage is unavailable. Real catalog requires temporary tab storage; demo and manual calculators still work');
  cleanCatalogCaches();catalogRemove('atlas:demo-choice');
  msg(storage==='sessionStorage'?'Game data ready for this tab only. Reloading…':'Game data ready. Reloading…');location.reload();
 }catch(e){load.textContent='Retry game data';msg('Could not load game data: '+(e instanceof Error?e.message:'Download or storage failed')+'. Retry or choose demo.');}
 finally{loadingCatalog=false;load.disabled=false;}
}
load?.addEventListener('click',()=>void activateCatalog());
clear?.addEventListener('click',()=>{catalogRemove(activeCatalogStorage());if(!staticPath)catalogRemove(browserCatalogStorage);chooseDemo();location.reload();});
if(optionalHosted){
 form?.addEventListener('submit',e=>{if(demoChosen())return;const value=(name:string)=>(form.elements.namedItem(name) as HTMLSelectElement|null)?.value||'';if(requiresCatalogForMode(id,id==='G07'?value('typeMode'):value('mode'),value('wheelSource'))){e.preventDefault();e.stopImmediatePropagation();msg('This mode requires real Pokémon data. Select Load real Pokémon data above.');document.querySelector('#catalog-control-actions')?.scrollIntoView({block:'nearest'});load?.focus();}},true);
}
if(autoStatic||autoHosted){
 form?.addEventListener('submit',e=>{if(loadingCatalog&&!demoChosen()){e.preventDefault();e.stopImmediatePropagation();msg('Real game data is loading. Choose demo to use the manual preview, or retry if loading fails.');}},true);
 void activateCatalog(true);
}

const ivSpecies=document.querySelector<HTMLSelectElement>('#ivSpecies'),ivStat=document.querySelector<HTMLSelectElement>('#ivStat'),baseStat=document.querySelector<HTMLInputElement>('#base'),kind=document.querySelector<HTMLSelectElement>('#kind');
const ivGeneration=document.querySelector<HTMLSelectElement>('#ivGeneration');
function syncIV(){if(!ivSpecies||!ivStat||!baseStat||!kind)return;const selected=creatures.find(c=>c.name===ivSpecies.value);const i=['HP','Attack','Defense','Sp. Attack','Sp. Defense','Speed'].indexOf(ivStat.value);baseStat.setCustomValidity('');baseStat.readOnly=!!selected;kind.disabled=!!selected;if(selected&&i>=0){try{baseStat.value=String(ivGeneration&&ivGeneration.value!=='Current'?historicalBaseStat(selected,i,Number(ivGeneration.value)):selected.stats[i]);baseStat.setCustomValidity('');}catch(e){baseStat.value='';baseStat.setCustomValidity(e instanceof Error?e.message:String(e));}kind.value=i===0?(selected.speciesId===292?'Fixed 1 HP':'HP'):'Other';}}
ivGeneration?.addEventListener('change',syncIV);ivSpecies?.addEventListener('change',syncIV);ivStat?.addEventListener('change',syncIV);form?.addEventListener('reset',()=>queueMicrotask(syncIV));syncIV();
