import {coverage,catalogVersion} from '../src/data/catalog-version.mjs';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const origin='https://pokemon-5nj.pages.dev';
const expected=process.env.EXPECTED_LIVE_SHA;
assert.match(expected||'',/^[a-f0-9]{40}$/);
const url=origin+'/build-info.json';
const r=await fetch(url+'?evidence='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(20000)});
assert.equal(r.status,200);const info=await r.json();assert.equal(info.commit,expected);assert.equal(info.ads,false);assert.equal(info.indexing,false);assert.equal(info.routeCount,13);
const output={commit:expected,origin,checkedAt:new Date().toISOString(),devices:[]};
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const ctx=await browser.newContext({viewport});const page=await ctx.newPage();const errors=[],failed=[],art=new Set();let catalogRequests=0;
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url().startsWith('https://raw.githubusercontent.com/PokeAPI/pokeapi/'))catalogRequests++;});
  page.on('response',r=>{if(r.url().startsWith('https://raw.githubusercontent.com/PokeAPI/sprites/')){if(r.ok())art.add(r.url());else failed.push(r.status()+' '+r.url());}});
  const ready=async selector=>{await page.waitForFunction(s=>{const a=[...document.querySelectorAll(s)];return a.length>0&&a.every(i=>i.complete&&i.naturalWidth>0)},selector,{timeout:60000});};
  await page.goto(origin+'/?count=3&team=1,25,150&catalog='+catalogVersion+'',{waitUntil:'domcontentloaded'});
  await page.locator('#result .result-card').first().waitFor({timeout:180000});
  assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),['Bulbasaur','Pikachu','Mewtwo']);
  await ready('#result .local-character-image');assert.equal(await page.locator('#result .local-character-image').count(),3);assert.equal(catalogRequests,18);
  await page.goto(origin+'/guess-the-pokemon/');assert.equal(await page.getByLabel('Quiz clue style').inputValue(),'Picture');
  await page.locator('#tool-form button[type=submit]').click();await ready('.quiz-local-image');
  await page.getByRole('button',{name:'Skip / reveal'}).click();assert.match(await page.locator('.quiz-feedback').innerText(),/Answer:/);
  await page.goto(origin+'/compare-pokemon/?catalog='+catalogVersion+'&compare=1,25,150');
  await ready('.comparison-media-grid .local-character-image');assert.equal(await page.locator('.comparison-media-grid .local-character-image').count(),3);
  await page.goto(origin+'/pokemon-wheel/');await page.locator('#wheelSource').selectOption('Catalog pool');await page.locator('#tool-form button[type=submit]').click();await page.getByRole('button',{name:'Skip animation'}).click();await ready('.wheel-media-result .local-character-image');
  assert.equal(catalogRequests,18);assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);assert.equal(overflow,false,'wheel horizontal overflow');
  output.devices.push({viewport,catalogRequests,decodedArtworkRequests:art.size,checks:['real team','picture quiz','comparison','wheel','cross-page cache','no page errors'],pass:true});
  await ctx.close();
 }
}finally{await browser.close();await mkdir('qa-output',{recursive:true});await writeFile('qa-output/live-artwork.json',JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify(output));}
