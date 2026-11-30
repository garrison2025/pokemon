import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {siteBrand} from '../src/config/site-brand.mjs';
import {assertHostedIndexInfo,assertHostedIndexPage} from '../scripts/hosted-index-policy.mjs';
import {coverage,catalogVersion} from '../src/data/catalog-version.mjs';
const origin=siteBrand.confirmedOrigin,source=process.env.MAIN_DOMAIN_TEST_SOURCE||origin;
assert.ok(source===origin||/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(source),'Use actual domain or isolated loopback test source only');
const isolated=source!==origin,expected=process.env.EXPECTED_LIVE_SHA;
assert.match(expected||'',/^[a-f0-9]{40}$/);
const response=await fetch(source+'/build-info.json?check='+Date.now(),{signal:AbortSignal.timeout(20000)});
assert.equal(response.status,200);if(!isolated)assert.match(response.headers.get('x-robots-tag')||'',/noindex/);
const info=await response.json();assert.equal(info.commit,expected);assertHostedIndexInfo(info);if(isolated)assert.equal(info.indexing,false);
const results=[],browser=await chromium.launch({headless:true});
try{
 for(const width of [375,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  if(isolated)await ctx.route(origin+'/**',async route=>{const u=new URL(route.request().url());await route.fulfill({response:await route.fetch({url:source+u.pathname+u.search})});});
  const page=await ctx.newPage(),errors=[],art=[];let downloads=0,mainNavigations=0;page.on('framenavigated',frame=>{if(frame===page.mainFrame())mainNavigations++;});
  page.on('pageerror',e=>errors.push(e.message));ctx.on('request',r=>{if(r.url().startsWith('https://raw.githubusercontent.com/PokeAPI/pokeapi/'))downloads++;if(r.url().startsWith('https://raw.githubusercontent.com/PokeAPI/sprites/'))art.push(r.url());});
  await page.goto(origin+'/?count=3&team=1,25,150&catalog='+catalogVersion);
  await page.waitForFunction(()=>document.querySelectorAll('#result .result-card').length===3,null,{timeout:180000});
  assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),['Bulbasaur','Pikachu','Mewtwo']);
  assert.match(await page.locator('#catalog-mode').textContent(),new RegExp(coverage.records.toLocaleString('en-US')));
  assert.equal(await page.locator('#result .stat-portrait').count(),3);assert.equal(downloads,17);assert.equal(mainNavigations,1,'Cold automatic catalog must not reload HTML');
  await page.goto(origin+'/guess-the-pokemon/');
  assert.equal(await page.getByLabel('Quiz clue style').inputValue(),'Text clues');
  await page.locator('#tool-form button[type=submit]').click();await page.locator('.quiz-clue .quiz-stat-visual').waitFor();assert.match(await page.locator('.quiz-clue .quiz-stat-visual').getAttribute('aria-label'),/^Mystery Pokémon base stats:/);await page.getByRole('button',{name:'Skip / reveal'}).click();assert.match(await page.locator('.quiz-feedback').textContent(),/Answer:/);
  await page.goto(origin+'/compare-pokemon/?catalog='+catalogVersion+'&compare=1,25,150');await page.locator('.comparison-chart').waitFor();
  assert.equal(await page.locator('.compare-stat').count(),6);
  await page.goto(origin+'/privacy/');assert.match(await page.locator('main').innerText(),/does not include advertising or analytics SDKs/);assert.match(await page.locator('main').innerText(),/child-directed treatment/);await page.goto(origin+'/credits/');assert.match(await page.locator('main').innerText(),/does not|do not claim/);await page.goto(origin+'/contact/');assert.equal(await page.locator('a[href="mailto:'+siteBrand.contactEmail+'"]').count(),1);
  for(const path of ['/','/favorite-pokemon-picker/','/pokemon-name-generator/','/pokemon-wheel/','/guess-the-pokemon/','/pokemon-type-calculator/','/random-pokemon-type-generator/','/pokemon-breeding-calculator/','/pokemon-nature-chart/','/pokemon-iv-calculator/','/compare-pokemon/','/pokemon-go-evolution-calculator/','/daily-pokemon-guess/']){
   const res=await page.goto(origin+path);assert.equal(res.status(),200,path);if(!isolated)assertHostedIndexPage(info,origin,path,res.headers()['x-robots-tag'],await res.text());else assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);await page.locator('#tool-form').waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,path+' overflow');
  }
  assert.equal(downloads,17);assert.deepEqual(art,[]);assert.deepEqual(errors,[]);
  results.push({width,routes:13,autoCatalog:true,records:coverage.records,catalogRequests:downloads,externalArtworkRequests:art.length,statVisuals:true,textQuiz:true,comparison:true,contact:true,pass:true});await ctx.close();
 }
}finally{await browser.close();await mkdir('qa-output',{recursive:true});await writeFile(isolated?'qa-output/main-domain-candidate-browser.json':'qa-output/main-domain-browser.json',JSON.stringify({origin,isolated,commit:expected,results},null,2)+'\n');console.log(JSON.stringify({origin,isolated,commit:expected,results}));}
