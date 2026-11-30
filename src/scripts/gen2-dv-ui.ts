import {gen2Relatedness} from '../lib/gen2-dv';
const form=document.querySelector<HTMLFormElement>('#gen2-dv-form');
const result=document.querySelector<HTMLElement>('#gen2-dv-result');
if(form&&result){
 const value=(id:string)=>form.querySelector<HTMLInputElement>('#'+id)!.valueAsNumber;
 const clear=()=>{result.textContent='';};
 form.addEventListener('input',clear);form.addEventListener('reset',clear);
 form.addEventListener('submit',e=>{e.preventDefault();try{
 const related=gen2Relatedness({defense:value('dv-def-0'),special:value('dv-sp-0')},{defense:value('dv-def-1'),special:value('dv-sp-1')});
 result.textContent=related?'Cannot breed: matching Defense DVs and matching or eight-apart Special DVs.':'No DV-related restriction detected. Species, egg groups and sex must still be compatible.';
 }catch(e){result.textContent=e instanceof Error?e.message:String(e);}});
}
