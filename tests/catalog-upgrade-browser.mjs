// Deliberately synthetic second revision, loopback only. Never write test snapshots into dist/public.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright';
import {serveStaticReview} from '../scripts/serve-static-catalog-review.mjs';
import {coverage,catalogVersion} from '../src/data/catalog-version.mjs';
const report=JSON.parse(await readFile('.private-static-review/manifest.json','utf8'));
const manifestPath='src/data/maintenance-coverage.json',originalManifest=await readFile(manifestPath,'utf8');
const originalSite=resolve('.private-static-review/site');
const original=JSON.parse(await readFile(join(originalSite,report.url),'utf8'));
assert.equal(original.pin,coverage.pins.catalog);
const candidatePin=createHash('sha1').update('SYNTHETIC QA ONLY '+original.pin).digest('hex');
const nextVersion='local-v2-'+candidatePin.slice(0,12);
const next=structuredClone(original);next.pin=candidatePin;
const changed=next.records.find(r=>r.id===1);assert.ok(changed.types.includes('Grass'));changed.types=['Water'];
const formId=10001+coverage.alternateVarieties;
next.records.push({...structuredClone(changed),id:formId,isDefault:false,name:'Synthetic QA form (not game data)',identifier:'synthetic-qa-form',category:'Other'});
const nextCoverage={...coverage,records:coverage.records+1,alternateVarieties:coverage.alternateVarieties+1,pins:{...coverage.pins,catalog:candidatePin},previousCatalogPins:[coverage.pins.catalog,...coverage.previousCatalogPins],normalMissing:[...coverage.normalMissing,formId],shinyMissing:[...coverage.shinyMissing,formId]};
const tmp=await mkdtemp(join(tmpdir(),'critter-synthetic-upgrade-')),site=join(tmp,'site');
let browser,server;
const closeServer=async()=>{if(server){const s=server;server=undefined;s.closeAllConnections();await new Promise((ok,reject)=>s.close(e=>e?reject(e):ok()));}};
const waitCatalog=async(page,n)=>page.locator('#catalog-mode').filter({hasText:n.toLocaleString('en-US')}).waitFor({timeout:60000});
const team=async(page,name)=>{await page.locator('#result .result-card strong').filter({hasText:name}).waitFor({timeout:60000});assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),[name]);};
const daily=async(page,origin,n)=>{await page.goto(origin+'/daily-pokemon-guess/');await waitCatalog(page,n);await page.locator('#mode').selectOption('Daily UTC');await page.locator('#tool-form button[type=submit]').click();await page.getByRole('button',{name:'Skip / reveal'}).click();const answer=(await page.locator('.quiz-feedback').textContent()).replace('See results','');await page.getByRole('button',{name:'See results'}).click();await page.locator('.quiz-finish').waitFor();return answer;};
try{
 // Compile distinct runtime pin/coverage into an isolated site. Restore manifest even on failure.
 try{await writeFile(manifestPath,JSON.stringify(nextCoverage,null,2)+'\n');execFileSync('npm',['exec','--offline','--','astro','build','--outDir',site],{stdio:'inherit',timeout:120000});}
 finally{await writeFile(manifestPath,originalManifest);}
 const bytes=JSON.stringify(next)+'\n',digest=createHash('sha256').update(bytes).digest('hex'),url='/data/pokemon-catalog-v2-'+candidatePin.slice(0,12)+'-'+digest+'.json';
 await mkdir(join(site,'data'),{recursive:true});await writeFile(join(site,url),bytes);
 for(const path of ['index.html','daily-pokemon-guess/index.html']){
  const file=join(site,path),html=await readFile(file,'utf8');
  assert.ok(html.includes('</head>'));await writeFile(file,html.replace('</head>','<meta name="atlas-static-catalog" content="'+url+'"></head>'));
 }
 const old=await serveStaticReview(0,originalSite);server=old.server;const origin=old.origin,port=Number(new URL(origin).port);
 browser=await chromium.launch({headless:true});const ctx=await browser.newContext({viewport:{width:390,height:900},reducedMotion:'reduce'});
 await ctx.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__qaClipboard=text;}}});});
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(new Date('2026-11-30T12:00:00Z'));
 const legacyUrl=origin+'/?count=1&type=Grass&team=1&catalog='+catalogVersion+'&traits=00000001';
 await page.goto(legacyUrl);await waitCatalog(page,coverage.records);await team(page,'Bulbasaur');
 await page.getByRole('button',{name:'Save team locally'}).click();
 await page.evaluate(v=>{localStorage.setItem('atlas:v1:G01:'+v,JSON.stringify(['Prior version history']));localStorage.removeItem('atlas:v1:G01:real');},catalogVersion);
 const before=await daily(page,origin,coverage.records);
 const savedDaily=await page.evaluate(()=>localStorage.getItem('atlas:v1:G13:real:daily-progress'));assert.ok(savedDaily);assert.deepEqual(JSON.parse(savedDaily),{'2026-11-30':false});
 await closeServer();const upgraded=await serveStaticReview(port,site);server=upgraded.server;assert.equal(upgraded.origin,origin);
 await page.goto(legacyUrl);await waitCatalog(page,nextCoverage.records);await team(page,'Bulbasaur');
 await page.waitForFunction(()=>document.querySelector('#message')?.textContent?.includes('earlier catalog'));
 assert.match(await page.locator('#history').textContent(),/Prior version history/);
 await page.getByText('Saved teams',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Copy team link'}).click();
 await page.waitForFunction(()=>typeof window.__qaClipboard==='string');
 const shared=await page.evaluate(()=>window.__qaClipboard);
 const sharedUrl=new URL(shared);assert.equal(sharedUrl.searchParams.get('catalog'),catalogVersion);assert.equal(sharedUrl.searchParams.get('team'),'1');assert.equal(sharedUrl.searchParams.get('traits'),'00000001');assert.equal(sharedUrl.searchParams.get('type'),'Grass');
 await page.getByRole('button',{name:'Save team locally'}).click();
 await page.goto(shared);await team(page,'Bulbasaur');await page.waitForFunction(()=>document.querySelector('#message')?.textContent?.includes('earlier catalog'));
 // A fresh draw must use the new catalog and current filter, not the historical pin.
 await page.locator('#tool-form button[type=submit]').click();await page.locator('#result .result-card strong').waitFor();assert.notEqual(await page.locator('#result .result-card strong').textContent(),'Bulbasaur');
 await page.getByRole('button',{name:'Copy team link'}).click();await page.waitForFunction(v=>window.__qaClipboard?.includes(v),nextVersion);
 const after=await daily(page,origin,nextCoverage.records);assert.equal(after,before);
 const progress=await page.evaluate(()=>localStorage.getItem('atlas:v1:G13:real:daily-progress'));assert.ok(progress);assert.deepEqual(JSON.parse(progress),JSON.parse(savedDaily));assert.equal(JSON.parse(progress)['2026-11-30'],false,'A completed skip must remain a recorded loss, not become a win');
 await closeServer();const restored=await serveStaticReview(port,originalSite);server=restored.server;
 await page.goto(legacyUrl);await waitCatalog(page,coverage.records);await team(page,'Bulbasaur');assert.match(await page.locator('#history').textContent(),/Prior version history/);
 assert.deepEqual(errors,[]);
 const evidence={synthetic:true,deployable:false,oldPin:original.pin,candidatePin,oldRecords:coverage.records,candidateRecords:nextCoverage.records,oldFiltersConflict:true,repeatedShare:true,historyPreserved:true,dailyIdentityStable:true,restored:true,pass:true};
 await mkdir('qa-output',{recursive:true});await writeFile('qa-output/catalog-upgrade-drill.json',JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence));
}finally{await browser?.close();await closeServer();await writeFile(manifestPath,originalManifest);await rm(tmp,{recursive:true,force:true});}
