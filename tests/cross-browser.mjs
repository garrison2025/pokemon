import assert from 'node:assert/strict';
import {startAstroTestServer} from './astro-test-server.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium,firefox,webkit} from 'playwright';
const host='http://127.0.0.1:4321';
const paths=['/','/favorite-pokemon-picker/','/pokemon-name-generator/','/pokemon-wheel/','/guess-the-pokemon/','/pokemon-type-calculator/','/random-pokemon-type-generator/','/pokemon-breeding-calculator/','/pokemon-nature-chart/','/pokemon-iv-calculator/','/compare-pokemon/','/pokemon-go-evolution-calculator/','/daily-pokemon-guess/'];
const server=startAstroTestServer('preview',4321);
const rows=[];
try{
 for(let i=0;i<60;i++){try{if((await fetch(host)).ok)break;}catch{}if(i===59)throw Error('Preview did not start');await new Promise(r=>setTimeout(r,500));}
 for(const [name,engine] of Object.entries({chromium,firefox,webkit})){
  const browser=await engine.launch({headless:true});
  try{
   for(const width of [1440,1024,768,390,375,320]){
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
    const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==host&&['http:','https:'].includes(u.protocol)){external.push(u.origin);return route.abort();}return route.continue();});
    for(const path of paths){
     const r=await page.goto(host+path);assert.equal(r.status(),200,name+' '+path);
     await page.locator('h1').waitFor({state:'visible'});assert.equal(await page.locator('h1').count(),1);await page.locator('main[data-tool-ready=true]').waitFor();assert.ok(await page.locator('#tool-form').isVisible());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+' '+width+' overflow '+path);
    }
    await page.goto(host+'/pokemon-nature-chart/');await page.locator('main[data-tool-ready=true]').waitFor();await page.context().setOffline(true);await page.locator('#search').fill('Bold');await page.locator('#tool-form button[type=submit]').focus();await page.keyboard.press('Enter');assert.match(await page.locator('#result').innerText(),/Bold/);
    await page.context().setOffline(false);assert.deepEqual(errors,[],name+' '+width+' page errors');assert.deepEqual(external,[],name+' unsolicited requests');
    rows.push({browser:name,width,routeCount:paths.length,offlineKeyboardNature:true,unsolicitedExternalRequests:0,pass:true});await page.close();
   }
  }finally{await browser.close();}
 }
}finally{await server.stop();await mkdir('qa-output',{recursive:true});await writeFile('qa-output/cross-browser.json',JSON.stringify({rows,complete:rows.length===18,scope:'Emulated viewports, engine-level smoke tests; not physical-device or full offline navigation evidence.'},null,2)+'\n');}
