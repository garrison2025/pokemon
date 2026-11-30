const form=document.querySelector<HTMLFormElement>('#tool-form');const result=document.querySelector<HTMLElement>('#result');const initial=result?.cloneNode(true);
const isGenerator=document.querySelector('main[data-tool="G01"]')!==null;
form?.addEventListener('reset',()=>{if(!result)return;if(isGenerator){const panel=document.createElement('div');panel.className='empty';const h=document.createElement('h3');h.textContent='Ready for a new draw';const p=document.createElement('p');p.textContent='Choose your settings and select Generate.';panel.append(h,p);result.replaceChildren(panel);}else if(initial)result.replaceChildren(...Array.from(initial.childNodes).map(n=>n.cloneNode(true)));});

const adv=document.querySelector<HTMLButtonElement>('#advanced-toggle');
function setAdvanced(open:boolean){if(!adv)return;adv.setAttribute('aria-expanded',String(open));const span=adv.querySelector('span');if(span)span.textContent=open?'−':'+';document.querySelectorAll<HTMLElement>('[data-advanced]').forEach(el=>el.hidden=!open);}
if(adv){const q=new URLSearchParams(location.search);setAdvanced(['stage','rarity','seed','unique','shiny','speciesSearch','secondType','abilitySearch','forms','sexFilter','starterFilter','assignedNature'].some(k=>q.has(k)));adv.addEventListener('click',()=>setAdvanced(adv.getAttribute('aria-expanded')!=='true'));}
const count=form?.elements.namedItem('count');const presets=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-count]'));
function syncCount(){if(count instanceof HTMLInputElement)presets.forEach(b=>{const active=b.dataset.count===count.value;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});}
if(count instanceof HTMLInputElement){presets.forEach(b=>b.addEventListener('click',()=>{count.value=b.dataset.count||'3';count.dispatchEvent(new Event('input',{bubbles:true}));}));count.addEventListener('input',syncCount);count.addEventListener('change',syncCount);form?.addEventListener('submit',syncCount);syncCount();form?.addEventListener('reset',()=>{requestAnimationFrame(()=>{syncCount();setAdvanced(false);});});}

const tabs=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-directory-group]'));
tabs.forEach(tab=>tab.addEventListener('click',()=>{const group=tab.dataset.directoryGroup;tabs.forEach(b=>{const active=b===tab;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});document.querySelectorAll<HTMLElement>('[data-tool-group]').forEach(card=>card.hidden=group!=='All'&&card.dataset.toolGroup!==group);}));

const search=document.querySelector<HTMLInputElement>('#creature-search');const creaturePicker=document.querySelector('#creatures');const selectionCount=document.querySelector('#creature-selection-count');
function filterPicker(){if(!search||!creaturePicker)return;const q=search.value.trim().toLowerCase();const options=Array.from(creaturePicker.querySelectorAll<HTMLInputElement>('input[type=checkbox]'));let shown=0;for(const x of options){const match=x.value.toLowerCase().includes(q);const show=x.checked||(match&&shown<60);x.closest('label')!.hidden=!show;if(show&&!x.checked)shown++;}if(selectionCount)selectionCount.textContent=options.filter(x=>x.checked).length+' selected · search for more';}
search?.addEventListener('input',filterPicker);creaturePicker?.addEventListener('change',e=>{const x=e.target;if(x instanceof HTMLInputElement&&x.checked&&creaturePicker.querySelectorAll('input:checked').length>6)x.checked=false;filterPicker();});document.querySelector('#tool-form')?.addEventListener('reset',()=>queueMicrotask(filterPicker));filterPicker();queueMicrotask(filterPicker);
document.addEventListener('atlas:tool-ready',()=>{filterPicker();syncCount();if(adv)setAdvanced(adv.getAttribute('aria-expanded')==='true');});

export {};
