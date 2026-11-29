import {breeding,type IVGame} from '../lib/breeding';
const root=document.querySelector<HTMLElement>('.breed-tool');
if(root){
 const get=<T extends HTMLElement>(id:string)=>root.querySelector<T>('#'+id)!;
 const form=get<HTMLFormElement>('breed-form'),result=get<HTMLElement>('breed-result');
 const val=(id:string)=>get<HTMLInputElement>(id).value;const num=(id:string)=>Number(val(id));
 const p=(i:number)=>({ivs:Array.from({length:6},(_,j)=>num('breed-p'+i+'-'+j)),nature:val('breed-nature-'+i),item:val('breed-item-'+i)});
 const percent=(p:number)=>p===0?'0%':p===1?'100%':(p*100).toLocaleString('en-US',{maximumSignificantDigits:5})+'%';
 const node=(tag:string,text:string,cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
 function render(){result.replaceChildren();try{const x=breeding({ivGame:val('breed-iv-game') as IVGame,a:p(0),b:p(1),targets:Array.from({length:6},(_,j)=>val('breed-target-'+j).trim()===''?null:num('breed-target-'+j)),nature:val('breed-desired'),eggs:num('breed-eggs'),masuda:get<HTMLInputElement>('breed-masuda').checked,charm:get<HTMLInputElement>('breed-charm').checked});
 const modern=x.ivGame==='Gen VI–IX';const metrics=node('div','','breed-metrics');for(const [label,value,detail] of [['All target IVs',percent(x.iv),x.inheritLabel],...(modern?[['Desired nature',percent(x.nature),'SwSh/SV actual nature, not mint'],['Shiny egg',percent(x.shiny),x.rolls+' rolls · SwSh/SV · about 1 in '+Math.round(x.shinyExpected).toLocaleString('en-US')]]:[])]){const card=node('div','','breed-metric');card.append(node('span',label),node('strong',value),node('small',detail));metrics.append(card);}result.append(metrics);
 const batch=node('div','','breed-batch');batch.append(node('h3','At least one success in '+num('breed-eggs').toLocaleString('en-US')+' eggs'),node('p','All target IVs: '+percent(x.ivBatch)),node('p','Expected eggs for target IVs: '+(x.ivExpected===null?'Impossible':x.ivExpected.toLocaleString('en-US',{maximumFractionDigits:2}))),...(modern?[node('p','Shiny: '+percent(x.shinyBatch)),node('p','Expected shiny eggs: '+Math.round(x.shinyExpected).toLocaleString('en-US'))]:[]));result.append(batch);
 const chart=node('div','','breed-distribution');chart.append(node('h3','Distribution of matching target stats'));for(const [i,v] of x.dist.entries()){const line=node('div','','breed-bar'),track=node('span','','breed-track'),fill=node('i','');fill.style.width=(v*100)+'%';track.append(fill);line.append(node('span',i+' / '+x.targetCount),track,node('b',percent(v)));chart.append(line);}result.append(chart,node('p','Conditional on egg generation by a compatible pair; separate probabilities, not a combined guarantee.','breed-note'));
 }catch(e){result.append(node('p',e instanceof Error?e.message:String(e),'breed-note'));}}
 function syncItems(){const game=val('breed-iv-game');for(const i of [0,1]){const select=get<HTMLSelectElement>('breed-item-'+i);for(const o of select.options)o.disabled=(game!=='Gen VI–IX'&&o.value==='Destiny Knot')||((game==='Ruby / Sapphire / FRLG'||game==='Emerald / DPPt')&&o.value.startsWith('Power '));if(select.selectedOptions[0]?.disabled)select.value='None';}}
 get<HTMLSelectElement>('breed-iv-game').addEventListener('change',syncItems);
 form.addEventListener('submit',e=>{e.preventDefault();render()});form.addEventListener('input',()=>result.replaceChildren());form.addEventListener('reset',()=>queueMicrotask(()=>{syncItems();render()}));syncItems();render();
}
