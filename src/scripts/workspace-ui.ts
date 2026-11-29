const nav=document.querySelector<HTMLElement>('#tool-nav');
const menu=document.querySelector<HTMLButtonElement>('#menu-toggle');
const filter=document.querySelector<HTMLInputElement>('#nav-filter');
const empty=document.querySelector<HTMLElement>('#nav-empty');
const mobile=matchMedia('(max-width: 950px)');
function closeMenu(){nav?.classList.remove('nav-open');menu?.setAttribute('aria-expanded','false');}
menu?.addEventListener('click',()=>{const open=nav?.classList.toggle('nav-open')??false;menu.setAttribute('aria-expanded',String(open));if(open)filter?.focus();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav?.classList.contains('nav-open')){closeMenu();menu?.focus();}});
mobile.addEventListener('change',closeMenu);
filter?.addEventListener('input',()=>{const q=filter.value.trim().toLowerCase();let total=0;document.querySelectorAll<HTMLElement>('.nav-group').forEach(group=>{let count=0;group.querySelectorAll<HTMLElement>('.nav-link').forEach(link=>{const yes=(link.dataset.search||'').includes(q);link.hidden=!yes;if(yes)count++;});group.hidden=!count;total+=count;});if(empty)empty.hidden=total>0;});
const form=document.querySelector<HTMLFormElement>('#tool-form');const result=document.querySelector<HTMLElement>('#result');const initial=result?.cloneNode(true);
const isGenerator=document.querySelector('main[data-tool="G01"]')!==null;
form?.addEventListener('reset',()=>{if(!result)return;if(isGenerator){const panel=document.createElement('div');panel.className='empty';const h=document.createElement('h3');h.textContent='Ready for a new draw';const p=document.createElement('p');p.textContent='Choose your settings and select Generate.';panel.append(h,p);result.replaceChildren(panel);}else if(initial)result.replaceChildren(...Array.from(initial.childNodes).map(n=>n.cloneNode(true)));});
