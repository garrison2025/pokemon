import {natureOdds,regionalOffspring,type NatureGame,type NaturePairing,type RegionalForm} from '../lib/nature-form-rules';
const get=<T extends HTMLInputElement|HTMLSelectElement>(id:string)=>document.querySelector<T>('#'+id)!;
const val=(id:string)=>get<HTMLSelectElement>(id).value;
const checked=(id:string)=>get<HTMLInputElement>(id).checked;
const percent=(p:number)=>(p*100).toLocaleString('en-US',{maximumFractionDigits:4})+'%';
function bind(formId:string,resultId:string,calculate:()=>string[]){
 const form=document.querySelector<HTMLFormElement>('#'+formId),out=document.querySelector<HTMLElement>('#'+resultId);
 if(!form||!out)return;
 form.addEventListener('input',()=>out.replaceChildren());
 form.addEventListener('submit',e=>{e.preventDefault();out.replaceChildren();try{for(const line of calculate()){const p=document.createElement('p');p.textContent=line;out.append(p);}}catch(error){const p=document.createElement('p');p.className='breed-note';p.textContent=error instanceof Error?error.message:String(error);out.append(p);}});
}
bind('nature-rule-form','nr-result',()=>{
 const parent=(i:number)=>({nature:val('nr-parent-'+i),stone:checked('nr-stone-'+i)});
 const r=natureOdds(val('nr-game') as NatureGame,val('nr-pair') as NaturePairing,parent(0),parent(1),val('nr-target'),checked('nr-language'));
 return ['Target nature (uniform random fallback reference): '+percent(r.probability),'Forced inheritance: '+percent(r.forced)];
});
bind('regional-rule-form','rf-result',()=>{
 const form=(id:string)=>val(id)==='None'?null:val(id) as RegionalForm;
 const r=regionalOffspring({native:val('rf-native') as RegionalForm,mother:form('rf-mother'),other:form('rf-other'),stunfiskSwsh:checked('rf-stunfisk')});
 return ['Expected offspring form: '+r.form,r.reason];
});
