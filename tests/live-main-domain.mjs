import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {siteBrand} from '../src/config/site-brand.mjs';
import {coverage,catalogVersion} from '../src/data/catalog-version.mjs';
const origin=siteBrand.confirmedOrigin,expected=process.env.EXPECTED_LIVE_SHA;
assert.match(expected||'',/^[a-f0-9]{40}$/);
const response=await fetch(origin+'/build-info.json?check='+Date.now(),{signal:AbortSignal.timeout(20000)});
assert.equal(response.status,200);assert.match(response.headers.get('x-robots-tag')||'',/noindex/);
const info=await response.json();assert.equal(info.commit,expected);assert.equal(info.indexing,false);assert.equal(info.ads,false);
const results=[],browser=await chromium.launch({headless:true});
try{
 for(const width of [375,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  const page=await ctx.newPage(),errors=[],art=[];let downloads=0;
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().startsWith('https://raw.githubusercontent.com/PokeAPI/pokeapi/'))downloads++;if(r.url().startsWith('https://raw.githubusercontent.com/PokeAPI/sprites/'))art.push(r.url());});
  await page.goto(origin+'/?count=3&team=1,25,150&catalog='+catalogVersion);
  await page.waitForFunction(()=>document.querySelectorAll('#result .result-card').length===3,null,{timeout:180000});
  assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),['Bulbasaur','Pikachu','Mewtwo']);
  assert.match(await page.locator('#catalog-mode').textContent(),new RegExp(coverage.records.toLocaleString('en-US')));
  assert.equal(await page.locator('#result .stat-portrait').count(),3);assert.equal(downloads,18);
  await page.goto(origin+'/guess-the-pokemon/');
  assert.equal(await page.getByLabel('Quiz clue style').inputValue(),'Text clues');
  await page.locator('#tool-form button[type=submit]').click();await page.getByRole('button',{name:'Skip / reveal'}).click();assert.match(await page.locator('.quiz-feedback').textContent(),/Answer:/);
  await page.goto(origin+'/compare-pokemon/?catalog='+catalogVersion+'&compare=1,25,150');await page.locator('.comparison-chart').waitFor();
  assert.equal(await page.locator('.compare-stat').count(),6);
  await page.goto(origin+'/contact/');assert.equal(await page.locator('a[href="mailto:'+siteBrand.contactEmail+'"]').count(),1);
  assert.equal(downloads,18);assert.deepEqual(art,[]);assert.deepEqual(errors,[]);
  results.push({width,autoCatalog:true,records:coverage.records,catalogRequests:downloads,externalArtworkRequests:art.length,statVisuals:true,textQuiz:true,comparison:true,contact:true,pass:true});await ctx.close();
 }
}finally{await browser.close();await mkdir('qa-output',{recursive:true});await writeFile('qa-output/main-domain-browser.json',JSON.stringify({origin,commit:expected,results},null,2)+'\n');console.log(JSON.stringify({origin,commit:expected,results}));}
