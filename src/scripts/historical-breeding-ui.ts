import {hiddenAbilityOdds,historicalShiny,type AbilityGame,type AbilityPair,type ShinyGame} from '../lib/historical-breeding';
import {atLeastOne} from '../lib/breeding';
const form=document.querySelector<HTMLFormElement>('#historical-breed-form');
const result=document.querySelector<HTMLElement>('#historical-breed-result');
if(form&&result){
 const get=<T extends HTMLInputElement|HTMLSelectElement>(id:string)=>form.querySelector<T>('#'+id)!;
 const value=(id:string)=>get<HTMLSelectElement>(id).value;
 const checked=(id:string)=>get<HTMLInputElement>(id).checked;
 const percent=(p:number)=>(p*100).toLocaleString('en-US',{maximumSignificantDigits:5})+'%';
 const node=(tag:string,text:string,cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n;};
 function render(){result!.replaceChildren();try{
  const count=get<HTMLInputElement>('hist-eggs').valueAsNumber;
  if(!Number.isInteger(count)||count<1||count>1000000)throw Error('Egg count must be 1–1,000,000.');
  const hidden=hiddenAbilityOdds(value('ha-game') as AbilityGame,value('ha-pair') as AbilityPair,checked('ha-parent'),checked('ha-child'));
  const shiny=historicalShiny(value('hist-shiny-game') as ShinyGame,checked('hist-masuda'),checked('hist-charm'));
  const metrics=node('div','','breed-metrics');
  for(const [label,p,detail] of [['Hidden Ability',hidden,'Conditional on confirmed availability'],['Shiny egg',shiny.probability,shiny.rolls+' rolls · base 1/'+shiny.denominator]] as const){
   const card=node('div','','breed-metric');card.append(node('span',label),node('strong',percent(p)),node('small',detail));metrics.append(card);
  }
  const batch=node('div','','breed-batch');batch.append(node('h3','At least one in '+count.toLocaleString('en-US')+' eggs'),node('p','Hidden Ability: '+percent(atLeastOne(hidden,count))),node('p','Shiny: '+percent(atLeastOne(shiny.probability,count))),node('p','Expected eggs for a shiny: '+Math.round(1/shiny.probability).toLocaleString('en-US')));
  result!.append(metrics,batch,node('p','Independent-egg reference. The two rule groups can be selected separately; no joint probability is implied.','breed-note'));
 }catch(e){result!.append(node('p',e instanceof Error?e.message:String(e),'breed-note'));}}
 form.addEventListener('submit',e=>{e.preventDefault();render()});form.addEventListener('input',()=>result.replaceChildren());form.addEventListener('reset',()=>queueMicrotask(render));render();
}
