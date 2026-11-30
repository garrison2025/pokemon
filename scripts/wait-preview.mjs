// Bounded propagation check, never deploys or changes settings.
import {mkdir,writeFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
const expected=process.env.GITHUB_SHA?.toLowerCase();
if(!expected||!/^([a-f0-9]{40})$/.test(expected))throw Error('A full GitHub commit SHA is required');
import {siteBrand} from '../src/config/site-brand.mjs';
const origin=process.env.LIVE_ORIGIN||siteBrand.previewOrigin;
if(![siteBrand.confirmedOrigin,siteBrand.previewOrigin].includes(origin))throw Error('Unknown live origin');
const attempts=[];
let matched=false;
for(let n=0;n<12;n++){
 const entry={attempt:n+1,at:new Date().toISOString()};
 try{
  const url=new URL('/build-info.json',origin);url.searchParams.set('_deployment_check',String(Date.now()));
  const res=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{'Cache-Control':'no-cache'}});
  entry.status=res.status;
  if(res.status===200){
   const info=await res.json();
   entry.commit=typeof info.commit==='string'?info.commit.slice(0,40):null;
   matched=info.commit===expected&&info.schema===1&&info.profile==='private-preview'&&info.routeCount===13&&info.indexing===false&&info.ads===false;
  }
 }catch(error){entry.error=String(error.message||error);}
 attempts.push(entry);console.log(JSON.stringify(entry));
 if(matched)break;
 if(n<11)await delay(15000);
}
await mkdir('qa-output',{recursive:true});
await writeFile(origin===siteBrand.confirmedOrigin?'qa-output/deployment-propagation-main.json':'qa-output/deployment-propagation.json',JSON.stringify({origin,expected,matched,attempts},null,2)+'\n');
if(!matched)console.warn('Build identity not confirmed during propagation window. Full response check will record the actual deployment state.');
