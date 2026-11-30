import {coverage,catalogVersion} from '../src/data/catalog-version.mjs';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {assertHostedIndexInfo} from '../scripts/hosted-index-policy.mjs';
const origin='https://pokemon-5nj.pages.dev';
const expected=process.env.EXPECTED_LIVE_SHA;
assert.match(expected||'',/^[a-f0-9]{40}$/);
const url=origin+'/build-info.json';
const r=await fetch(url+'?evidence='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(20000)});
assert.equal(r.status,200);const info=await r.json();assert.equal(info.commit,expected);assertHostedIndexInfo(info);assert.match(r.headers.get('x-robots-tag')||'',/noindex/i);
const output={commit:expected,origin,checkedAt:new Date().toISOString(),devices:[]};
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const ctx=await browser.newContext({viewport});const page=await ctx.newPage();const errors=[],art=[];let catalogRequests=0;
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url().startsWith('https://raw.githubusercontent.com/PokeAPI/pokeapi/'))catalogRequests++;if(r.url().startsWith('https://raw.githubusercontent.com/PokeAPI/sprites/'))art.push(r.url());});
  const initial=await page.goto(origin+'/?count=3&team=1,25,150&catalog='+catalogVersion,{waitUntil:'domcontentloaded'});assert.match(initial.headers()['x-robots-tag']||'',/noindex/i);
  await page.waitForFunction(()=>document.querySelectorAll('#result .result-card').length===3,null,{timeout:180000});
  assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),['Bulbasaur','Pikachu','Mewtwo']);
  assert.equal(await page.locator('#result .stat-portrait').count(),3);assert.equal(catalogRequests,17);
  assert.equal(await page.locator('#legacy-domain-link').getAttribute('href'),'https://critterslate.com/?count=3&team=1,25,150&catalog='+catalogVersion);
  await page.goto(origin+'/guess-the-pokemon/');assert.equal(await page.getByLabel('Quiz clue style').inputValue(),'Text clues');
  await page.locator('#tool-form button[type=submit]').click();await page.getByRole('button',{name:'Skip / reveal'}).click();assert.match(await page.locator('.quiz-feedback').innerText(),/Answer:/);
  await page.goto(origin+'/compare-pokemon/?catalog='+catalogVersion+'&compare=1,25,150');await page.locator('.comparison-chart').waitFor();assert.equal(await page.locator('.compare-stat').count(),6);
  await page.goto(origin+'/pokemon-wheel/');await page.locator('#wheelSource').selectOption('Catalog pool');await page.locator('#tool-form button[type=submit]').click();await page.getByRole('button',{name:'Skip animation'}).click();await page.locator('.winner-revealed').waitFor();
  assert.equal(catalogRequests,17);assert.deepEqual(errors,[]);assert.deepEqual(art,[]);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);assert.equal(overflow,false,'wheel horizontal overflow');
  output.devices.push({viewport,catalogRequests,externalArtworkRequests:art.length,checks:['real team','text quiz','comparison','wheel','migration link','cross-page cache','zero artwork requests','no page errors'],pass:true});
  await ctx.close();
 }
}finally{await browser.close();await mkdir('qa-output',{recursive:true});await writeFile('qa-output/live-artwork.json',JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify(output));}
