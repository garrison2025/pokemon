const nav=document.querySelector<HTMLElement>('#tool-nav');
const menu=document.querySelector<HTMLButtonElement>('#menu-toggle');
const filter=document.querySelector<HTMLInputElement>('#nav-filter');
const empty=document.querySelector<HTMLElement>('#nav-empty');
const mobile=matchMedia('(max-width: 950px)');
function closeMenu(){nav?.classList.remove('nav-open');menu?.setAttribute('aria-expanded','false');}
menu?.addEventListener('click',()=>{const open=nav?.classList.toggle('nav-open')??false;menu.setAttribute('aria-expanded',String(open));if(open)filter?.focus();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav?.classList.contains('nav-open')){closeMenu();menu?.focus();}});
mobile.addEventListener('change',closeMenu);
document.querySelector('#menu-close')?.addEventListener('click',()=>{closeMenu();menu?.focus();});
document.addEventListener('pointerdown',e=>{if(nav?.classList.contains('nav-open')&&e.target instanceof Node&&!nav.contains(e.target)&&!menu?.contains(e.target))closeMenu();});
filter?.addEventListener('input',()=>{const q=filter.value.trim().toLowerCase();let total=0;document.querySelectorAll<HTMLElement>('.nav-group').forEach(group=>{let count=0;group.querySelectorAll<HTMLElement>('.nav-link').forEach(link=>{const yes=(link.dataset.search||'').includes(q);link.hidden=!yes;if(yes)count++;});group.hidden=!count;total+=count;});if(empty)empty.hidden=total>0;});

// Shell controls must not wait for the species catalog or heavy engine module.
function readTheme(){for(const name of ['localStorage','sessionStorage'] as const)try{const value=window[name].getItem('atlas:theme');if(value!==null)return value;}catch{}return null;}
if(readTheme()==='dark')document.documentElement.classList.add('dark');
document.querySelector('#theme-toggle')?.addEventListener('click',()=>{const dark=document.documentElement.classList.toggle('dark');for(const name of ['localStorage','sessionStorage'] as const)try{window[name].setItem('atlas:theme',dark?'dark':'light');break;}catch{}});
