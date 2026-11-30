import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import {chromium} from 'playwright';
const origin='https://critterslate.com',expected=process.env.EXPECTED_LIVE_SHA,root=process.env.ATLAS_AUDIT_ROOT;
assert.match(expected||'',/^[a-f0-9]{40}$/);assert.ok(root);
async function verifyIdentity(){
 const response=await fetch(origin+'/build-info.json?performance='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(20000)});
 assert.equal(response.status,200);const info=await response.json();assert.equal(info.commit,expected);assert.equal(info.indexing,true);assert.equal(info.ads,false);return info;
}
await verifyIdentity();
const paths=JSON.parse(await readFile('docs/route-release-manifest.json','utf8')).routes.map(r=>r.url);
assert.equal(paths.length,13);
const tmp=await mkdtemp(join(tmpdir(),'atlas-production-performance-'));
const report={origin,expected,scope:'Live indexed website, Lighthouse 12.8.2 simulated lab, not field INP or physical-device evidence',targets:{mobilePerformance:90,desktopPerformance:95,lcpMs:2500,cls:0.1,tbtMs:200,seo:95,accessibility:95},rows:[],failures:[],pass:false};
const lighthouse=join(root,'node_modules/lighthouse/cli/index.js');
const criteria=(row,mode)=>row.scores.performance>=report.targets[mode+'Performance']&&row.lcpMs<=2500&&row.cls<=.1&&row.tbtMs<=200&&row.scores.seo>=95&&row.scores.accessibility>=95;
const diagnosticIds=['largest-contentful-paint-element','lcp-breakdown-insight','lcp-discovery-insight','render-blocking-resources','render-blocking-insight','network-dependency-tree-insight','mainthread-work-breakdown','bootup-time','unused-javascript','unused-css-rules','layout-shifts','cls-culprits-insight','server-response-time','document-latency-insight','third-parties-insight','total-byte-weight','network-requests','uses-long-cache-ttl'];
async function audit(path,mode,trial){
 const out=join(tmp,mode+'-'+paths.indexOf(path)+'-'+trial+'.json');
 const args=[lighthouse,origin+path,'--quiet','--only-categories=performance,accessibility,seo','--output=json','--output-path='+out,'--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage','--max-wait-for-load=45000'];
 if(mode==='desktop')args.push('--preset=desktop');
 await promisify(execFile)(process.execPath,args,{env:{...process.env,CHROME_PATH:chromium.executablePath()},timeout:110000,maxBuffer:3000000});
 const d=JSON.parse(await readFile(out,'utf8'));assert.ok(!d.runtimeError,JSON.stringify(d.runtimeError));assert.equal(new URL(d.finalDisplayedUrl).origin,origin);assert.equal(new URL(d.finalDisplayedUrl).pathname,path);
 const a=d.audits,scores=Object.fromEntries(Object.entries(d.categories).map(([k,v])=>[k,Math.round(v.score*100)]));
 const row={trial,scores,lcpMs:a['largest-contentful-paint'].numericValue,cls:a['cumulative-layout-shift'].numericValue,tbtMs:a['total-blocking-time'].numericValue,fcpMs:a['first-contentful-paint'].numericValue,ttfbMs:a['server-response-time']?.numericValue,bytes:a['total-byte-weight']?.numericValue,crawlable:a['is-crawlable'].score,canonical:a.canonical.score,diagnostics:{}};
 for(const id of diagnosticIds){const x=a[id];if(x)row.diagnostics[id]={score:x.score,displayValue:x.displayValue,numericValue:x.numericValue,details:x.details};}
 // Keep full Lighthouse JSON, including diagnostic node selectors, timing and request waterfalls.
 await writeFile('qa-output/lighthouse-'+mode+'-'+paths.indexOf(path)+'-'+trial+'.json',JSON.stringify(d));
 console.log('PRODUCTION '+JSON.stringify({path,mode,trial,scores,lcpMs:row.lcpMs,cls:row.cls,tbtMs:row.tbtMs,ttfbMs:row.ttfbMs,bytes:row.bytes}));
 return row;
}
const median=xs=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)];
try{
 await mkdir('qa-output',{recursive:true});
 for(const mode of ['mobile','desktop'])for(const path of paths){
  const trials=[];let errors=[];
  try{
   for(let i=1;i<=3;i++){
    try{trials.push(await audit(path,mode,i));}catch(e){errors.push(String(e.message||e).slice(0,1500));console.error('Audit failed '+mode+' '+path+' '+errors.at(-1));}
    if(i===1&&trials.length===1&&criteria(trials[0],mode)&&trials[0].crawlable===1&&trials[0].canonical===1)break;
   }
   if(!trials.length||trials.length===2||trials.length===1&&errors.length){report.failures.push({path,mode,reason:'Incomplete measurement',errors});report.rows.push({path,mode,trials,errors,pass:false});continue;}
   const summary={scores:Object.fromEntries(['performance','accessibility','seo'].map(k=>[k,median(trials.map(x=>x.scores[k]))])),lcpMs:median(trials.map(x=>x.lcpMs)),cls:median(trials.map(x=>x.cls)),tbtMs:median(trials.map(x=>x.tbtMs)),fcpMs:median(trials.map(x=>x.fcpMs))};
   const pass=criteria(summary,mode)&&trials.every(t=>t.crawlable===1&&t.canonical===1);
   const row={path,mode,...summary,pass,trials,errors};report.rows.push(row);
   if(!pass)report.failures.push({path,mode,...summary});
  }finally{await writeFile('qa-output/production-performance-budget.json',JSON.stringify(report,null,2));}
 }
 await verifyIdentity();assert.equal(report.rows.length,26);assert.equal(report.failures.length,0,JSON.stringify(report.failures));report.pass=true;
}finally{await writeFile('qa-output/production-performance-budget.json',JSON.stringify(report,null,2));await rm(tmp,{recursive:true,force:true});}
