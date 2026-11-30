import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import {resolve4,resolve6,resolveMx} from 'node:dns/promises';
import {chromium} from 'playwright';
import {checkContrastSurfaces} from './contrast-check.mjs';
import {coverage,catalogVersion} from '../src/data/catalog-version.mjs';
const origin='https://critterslate.com',expected=process.env.EXPECTED_LIVE_SHA,root=process.env.ATLAS_AUDIT_ROOT;
assert.match(expected||'',/^[a-f0-9]{40}$/);assert.ok(root);
const info=await (await fetch(origin+'/build-info.json?qa='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(20000)})).json();
assert.equal(info.commit,expected);assert.equal(info.indexing,true);assert.equal(info.ads,false);
const paths=JSON.parse(await readFile('docs/route-release-manifest.json','utf8')).routes.map(r=>r.url);
const tmp=await mkdtemp(join(tmpdir(),'critterslate-live-'));const report={origin,expected,scope:'Actual indexed production domain; mobile simulated lab, not CrUX or physical device',lighthouse:[],realData:{},dns:{},pass:false};let browser;
try{
 const lighthouse=join(root,'node_modules/lighthouse/cli/index.js');
 for(const [i,path] of paths.entries()){
  try{
   const out=join(tmp,i+'.json');await promisify(execFile)(process.execPath,[lighthouse,origin+path,'--quiet','--only-categories=performance,accessibility,seo','--output=json','--output-path='+out,'--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage','--max-wait-for-load=45000'],{env:{...process.env,CHROME_PATH:chromium.executablePath()},timeout:100000,maxBuffer:3000000});
   const data=JSON.parse(await readFile(out,'utf8'));assert.ok(!data.runtimeError,JSON.stringify(data.runtimeError));assert.equal(new URL(data.finalDisplayedUrl).origin,origin);assert.equal(new URL(data.finalDisplayedUrl).pathname,path);
   const scores=Object.fromEntries(Object.entries(data.categories).map(([k,v])=>[k,Math.round(v.score*100)]));
   const row={path,scores,lcpMs:data.audits['largest-contentful-paint']?.numericValue,cls:data.audits['cumulative-layout-shift']?.numericValue,crawlable:data.audits['is-crawlable'].score,canonical:data.audits.canonical.score,failedSeo:data.categories.seo.auditRefs.filter(r=>r.weight>0&&data.audits[r.id].score!==1).map(r=>r.id)};
   report.lighthouse.push(row);console.log('LIVE Lighthouse '+JSON.stringify(row));
  }catch(e){report.lighthouse.push({path,error:String(e.message||e)});console.error('LIVE Lighthouse error '+path+' '+String(e.message||e).slice(0,250));}
 }
 browser=await chromium.launch({headless:true});const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'});const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
 let raw=0,art=0;const failed=[],errors=[];ctx.on('request',r=>{if(r.url().startsWith('https://raw.githubusercontent.com/PokeAPI/pokeapi/'))raw++;if(r.url().startsWith('https://raw.githubusercontent.com/PokeAPI/sprites/'))art++;});page.on('requestfailed',r=>failed.push({url:r.url(),failure:r.failure()?.errorText}));page.on('pageerror',e=>errors.push(e.message));
 await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 report.optionalCold=[];
 for(const path of ['/pokemon-name-generator/','/pokemon-wheel/','/pokemon-type-calculator/','/random-pokemon-type-generator/','/pokemon-breeding-calculator/','/pokemon-nature-chart/','/pokemon-iv-calculator/','/pokemon-go-evolution-calculator/']){
 const start=Date.now();await page.goto(origin+path,{waitUntil:'domcontentloaded'});await page.locator('#catalog-mode').filter({hasText:'Ready · optional Pokémon catalog'}).waitFor();await page.locator('#tool-form button[type=submit]').click();assert.equal(raw,0,path+' unnecessary catalog request');report.optionalCold.push({path,firstActionMs:Date.now()-start,rawRequests:raw});
 }console.log('LIVE optional cold '+JSON.stringify(report.optionalCold));
 const start=Date.now();await page.goto(origin+'/?count=3&team=1,25,150&catalog='+catalogVersion,{waitUntil:'domcontentloaded'});await page.locator('#catalog-mode').filter({hasText:coverage.records.toLocaleString('en-US')}).waitFor({timeout:180000});await page.waitForFunction(()=>document.querySelectorAll('#result .result-card').length===3,null,{timeout:180000});report.realData.coldReadyMs=Date.now()-start;assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),['Bulbasaur','Pikachu','Mewtwo']);report.realData.rawRequestsCold=raw;
 const warm=Date.now();await page.goto(origin+'/compare-pokemon/?catalog='+catalogVersion+'&compare=1,25,150');await page.locator('.comparison-chart').waitFor();report.realData.warmCompareMs=Date.now()-warm;report.realData.rawRequestsWarm=raw;
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
 await page.goto(origin+'/favorite-pokemon-picker/');await page.locator('#rankMode').selectOption('Quick preference test');await page.locator('#tool-form button[type=submit]').click();report.realData.lightContrast=await checkContrastSurfaces(page);await page.locator('#theme-toggle').click();report.realData.darkContrast=await checkContrastSurfaces(page);
 Object.assign(report.realData,{records:coverage.records,artRequests:art,failed,errors});assert.ok(raw>=17&&raw<=34,'Unexpected upstream request count');assert.equal(report.realData.rawRequestsWarm,report.realData.rawRequestsCold);assert.equal(art,0);assert.deepEqual(errors,[]);console.log('LIVE real data '+JSON.stringify({...report.realData,lightContrast:{count:report.realData.lightContrast.count,minRatio:report.realData.lightContrast.minRatio},darkContrast:{count:report.realData.darkContrast.count,minRatio:report.realData.darkContrast.minRatio}}));
 for(const [key,lookup] of [['wwwA',()=>resolve4('www.critterslate.com')],['wwwAAAA',()=>resolve6('www.critterslate.com')],['mx',()=>resolveMx('critterslate.com')]])try{report.dns[key]=await lookup();}catch(e){report.dns[key]={error:e.code||e.message};}
 try{const res=await fetch('https://www.critterslate.com/pokemon-nature-chart/?test=1',{redirect:'manual',signal:AbortSignal.timeout(10000)});report.dns.wwwRedirect={status:res.status,location:res.headers.get('location'),pass:res.status===301&&res.headers.get('location')===origin+'/pokemon-nature-chart/?test=1'};}catch(e){report.dns.wwwRedirect={pass:false,error:String(e.message||e)};}console.log('LIVE domain DNS '+JSON.stringify(report.dns));
 assert.equal(report.lighthouse.length,13);assert.ok(report.lighthouse.every(r=>r.scores?.seo>=95&&r.crawlable===1&&r.canonical===1),'Live SEO threshold failed or incomplete');report.pass=true;
}finally{await browser?.close();await rm(tmp,{recursive:true,force:true});await mkdir('qa-output',{recursive:true});await writeFile('qa-output/actual-indexed-production-lab.json',JSON.stringify(report,null,2)+'\n');}
