import {creatures,realCatalog} from '../data/catalog';
import {solveSixIV,ivStatNames,formatIVCandidates} from '../lib/core-finish';
import type {IVRule} from '../lib/engine';
const form=document.querySelector<HTMLFormElement>('#six-iv-form'),out=document.querySelector<HTMLElement>('#six-iv-result');
if(form&&out){
 const get=<T extends HTMLInputElement|HTMLSelectElement>(id:string)=>form.querySelector<T>('#'+id)!;
 const val=(id:string)=>get(id).value;
 const num=(id:string)=>get<HTMLInputElement>(id).valueAsNumber;
 const species=get<HTMLSelectElement>('six-species');
 if(realCatalog)species.append(...creatures.map(c=>new Option(c.name,String(c.id))));else species.disabled=true;
 species.addEventListener('change',()=>{const c=creatures.find(c=>String(c.id)===species.value);if(c){c.stats.forEach((v,i)=>get<HTMLInputElement>('six-base-'+i).value=String(v));get<HTMLInputElement>('six-fixed-hp').checked=c.speciesId===292;}});
 form.addEventListener('input',()=>out.replaceChildren());
 form.addEventListener('reset',()=>out.replaceChildren());
 form.addEventListener('submit',e=>{e.preventDefault();out.replaceChildren();try{
  const level=num('six-level'),rule=val('six-rule') as IVRule,bases=ivStatNames.map((_,i)=>num('six-base-'+i)),evs=ivStatNames.map((_,i)=>val('six-ev-'+i)===''?null:num('six-ev-'+i));
  if(evs.reduce<number>((sum,v)=>sum+(v??0),0)>510)throw Error('Known EVs exceed the total limit of 510.');
  const stat=val('six-characteristic'),x=solveSixIV({bases,observations:ivStatNames.map((_,i)=>[{level,stat:num('six-observed-'+i),ev:evs[i]}]),rule,nature:val('six-nature'),fixedHp:get<HTMLInputElement>('six-fixed-hp').checked,characteristic:stat===''?null:{stat:Number(stat),remainder:Number(val('six-remainder'))}});
  const p=document.createElement('p');p.textContent=x.matchedNatures?x.matchedNatures+' compatible nature(s). Candidate values by stat:':'No compatible shared nature or IV spread. Check observations.';out.append(p);
  if(x.matchedNatures){const table=document.createElement('table');for(let i=0;i<6;i++){const row=table.insertRow(),head=document.createElement('th');head.scope='row';head.textContent=ivStatNames[i];row.append(head);row.insertCell().textContent=formatIVCandidates(x.candidates[i]);}const wrap=document.createElement('div');wrap.className='table-wrap';wrap.append(table);out.append(wrap);}
 }catch(error){const p=document.createElement('p');p.textContent=error instanceof Error?error.message:String(error);out.append(p);}});
}
