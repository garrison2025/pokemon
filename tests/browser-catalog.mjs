import {coverage,catalogVersion} from '../src/data/catalog-version.mjs';
import assert from 'node:assert/strict';
import {startAstroTestServer} from './astro-test-server.mjs';
import {chromium} from 'playwright';
const host='http://127.0.0.1:4323';
const server=startAstroTestServer('preview',4323);
let browser;
try{for(let i=0;i<90;i++){try{if((await fetch(host)).ok)break}catch{}if(i===89)throw Error('Preview failed');await new Promise(r=>setTimeout(r,500));}
browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1280,height:900}});const page=await context.newPage();const errors=[];let downloads=0;page.on('pageerror',e=>errors.push(e.message));context.on('request',r=>{if(r.url().startsWith('https://raw.githubusercontent.com/'))downloads++});
await page.goto(host+'/');await page.locator('#choose-real').waitFor();assert.equal(downloads,0);assert.equal(await page.locator('#result .result-card').count(),0);
await page.goto(host+'/?count=3&team=1,25,150&catalog='+catalogVersion+'&traits=00000001,00000002,00000003');await page.locator('#load-catalog').waitFor();assert.equal(downloads,0);assert.match(await page.locator('#message').innerText(),/requires the matching game catalog/);assert.equal(await page.locator('#result .result-card').count(),0);
await page.locator('#load-catalog').click();await page.locator('#catalog-mode').filter({hasText:coverage.records.toLocaleString('en-US')}).waitFor({timeout:180000}).catch(async e=>{throw Error('Catalog hydration failed: '+await page.locator('#catalog-status').innerText(),{cause:e});});
assert.equal(downloads,17);assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),['Bulbasaur','Pikachu','Mewtwo']);assert.match(await page.locator('#message').innerText(),/Shared team loaded/);assert.equal(await page.locator('#eligible-count').textContent(),String(coverage.defaultSpecies));assert.match(await page.locator('#catalog-mode').textContent(),new RegExp(coverage.records.toLocaleString('en-US')));assert.match(await page.locator('#team-coverage-summary').innerText(),/Shared weaknesses:/);
await page.goto(host+'/?count=3&team=1,25,150&catalog='+catalogVersion+'');await page.waitForFunction(()=>document.querySelectorAll('#result .result-card').length===3);assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),['Bulbasaur','Pikachu','Mewtwo']);assert.equal(await page.locator('#generation option').count(),10);assert.equal(await page.locator('#forms option').count(),6);assert.equal(downloads,17);
await page.goto(host+'/?count=3&generation=1&starterFilter=Regional+starter+trios&sexFilter=Female&assignedNature=Jolly');await page.locator('#result .result-card').first().waitFor();assert.equal(await page.locator('#eligible-count').textContent(),'3');assert.deepEqual((await page.locator('#result .result-card strong').allTextContents()).sort(),['Bulbasaur','Charmander','Squirtle']);assert.match(await page.locator('#result .card-detail').first().innerText(),/Simulated nature: Jolly/);await page.goto(host+'/?count=3&team=1,25,150&catalog='+catalogVersion+'');
await page.locator('#result .detail-action').first().click();await page.getByRole('button',{name:'Load evolution conditions'}).click();await page.locator('.evolution-rule').first().waitFor({timeout:90000});assert.match(await page.locator('.evolution-rule-list').innerText(),/Ivysaur/);assert.match(await page.locator('.evolution-rule-list').innerText(),/Minimum level: 16/);assert.equal(downloads,25);await page.keyboard.press('Escape');
await page.goto(host+'/favorite-pokemon-picker/');await page.locator('#rankMode').selectOption('Generation / type grid');await page.locator('#tool-form button[type=submit]').click();assert.equal(await page.getByLabel('Favorite grid generation').locator('option').count(),9);await page.getByLabel('Favorite Grass in generation 1',{exact:true}).selectOption('1');await page.getByLabel('Favorite Poison in generation 1',{exact:true}).selectOption('1');assert.match(await page.locator('#generation-favorites').innerText(),/2 cells saved/);await page.getByLabel('Favorite grid generation').selectOption('9');assert.equal(await page.locator('#generation-favorites .favorite-type-card').count(),18);assert.equal(downloads,25);
await page.goto(host+'/pokemon-wheel/');await page.locator('#wheelSource').selectOption('Catalog pool');await page.locator('#generation').selectOption('1');await page.locator('#tool-form button[type=submit]').click();await page.locator('.winner-revealed').waitFor();assert.match(await page.locator('.wheel-pool-count').innerText(),/151 candidates/);await page.goto(host+'/pokemon-breeding-calculator/');await page.locator('#parentA').selectOption('Venusaur');await page.locator('#parentB').selectOption('Bulbasaur');await page.locator('#tool-form button[type=submit]').click();assert.match(await page.locator('.offspring-summary').innerText(),/Bulbasaur/);assert.match(await page.locator('.offspring-summary').innerText(),/Source egg cycle counter: 20/);assert.match(await page.locator('.hatch-estimate').innerText(),/2433–2560/);await page.getByLabel('Hatch estimate game').selectOption('Scarlet/Violet');assert.match(await page.locator('.hatch-estimate').innerText(),/2561–2688/);await page.getByLabel('Hatch estimate game').selectOption('Gen IV');await page.getByLabel('Egg cycle counter for selected game').fill('5');assert.match(await page.locator('.hatch-estimate').innerText(),/1276–1530/);await page.locator('#parentA').selectOption('Azumarill');await page.locator('#parentB').selectOption('Ditto');await page.locator('#sexB').selectOption('Genderless');await page.locator('#tool-form button[type=submit]').click();assert.match(await page.locator('.offspring-summary').innerText(),/Marill/);await page.locator('#incenseA').selectOption('Sea Incense');await page.locator('#tool-form button[type=submit]').click();assert.match(await page.locator('.offspring-summary').innerText(),/Azurill/);await page.locator('#breedingGen').selectOption('9');await page.locator('#incenseA').selectOption('None');await page.locator('#tool-form button[type=submit]').click();assert.match(await page.locator('.offspring-summary').innerText(),/Azurill/);
await page.locator('#parentA').selectOption('Gardevoir');await page.locator('#parentB').selectOption('Machamp');await page.locator('#sexB').selectOption('Male');await page.locator('#breedingGen').selectOption('7');await page.locator('#tool-form button[type=submit]').click();assert.match(await page.locator('#result').innerText(),/Incompatible: different egg groups/);await page.locator('#breedingGen').selectOption('8');await page.locator('#tool-form button[type=submit]').click();assert.match(await page.locator('#result').innerText(),/Potentially compatible/);await page.goto(host+'/pokemon-iv-calculator/');await page.locator('#ivSpecies').selectOption('Pikachu');await page.locator('#ivStat').selectOption('Defense');await page.locator('#ivGeneration').selectOption('5');assert.equal(await page.locator('#base').inputValue(),'30');await page.locator('#ivGeneration').selectOption('Current');await page.locator('#ivSpecies').selectOption('Bulbasaur');await page.locator('#ivStat').selectOption('Attack');assert.equal(await page.locator('#base').inputValue(),'49');await page.locator('#observations').fill('100, 134, 0');await page.locator('#nature').selectOption('1');await page.locator('#tool-form button[type="submit"]').click();assert.equal(await page.locator('.iv-grid .possible').count(),1);assert.equal(await page.locator('.iv-grid .possible').textContent(),'31');await page.locator('#ivRule').selectOption('Gen III–V');await page.locator('#ivEVMode').selectOption('Separate EV per observation');await page.locator('#observations').fill('100, 134, 0\n100, 197, 255');await page.locator('#tool-form button[type="submit"]').click();assert.equal(await page.locator('.iv-grid .possible').textContent(),'31');
await page.goto(host+'/compare-pokemon/');await page.locator('#creature-search').fill('Mewtwo');await page.locator('#creatures input[value="Mewtwo"]').check();await page.locator('#tool-form button[type="submit"]').click();await page.locator('.comparison-chart').waitFor();assert.equal(await page.locator('.compare-stat').count(),6);
await page.locator('#clear-catalog').click();await page.locator('#load-catalog').waitFor();assert.equal(await page.locator('#creatures input').count(),12);assert.equal(downloads,25);assert.deepEqual(errors,[]);
// Exercise the real hosted-preview hostname against the exact locally built files.
// Only the source CSV requests leave the test origin, as in the hosted preview.
const hosted=await browser.newContext({viewport:{width:390,height:844}});
await hosted.route('https://pokemon-5nj.pages.dev/**',async route=>{
 const u=new URL(route.request().url());
 const response=await route.fetch({url:host+u.pathname+u.search});
 await route.fulfill({response});
});
const h=await hosted.newPage();let hostedRequests=0,artRequests=0,workerStarts=0;
h.on('worker',()=>workerStarts++);
hosted.on('request',req=>{if(req.url().startsWith('https://raw.githubusercontent.com/PokeAPI/pokeapi/'))hostedRequests++;if(req.url().startsWith('https://raw.githubusercontent.com/PokeAPI/sprites/'))artRequests++});
for(const path of ['/pokemon-name-generator/','/pokemon-wheel/','/pokemon-type-calculator/','/random-pokemon-type-generator/','/pokemon-breeding-calculator/','/pokemon-nature-chart/','/pokemon-iv-calculator/','/pokemon-go-evolution-calculator/']){
 await h.goto('https://pokemon-5nj.pages.dev'+path);await h.locator('#catalog-mode').filter({hasText:'Ready · optional Pokémon catalog'}).waitFor();
 assert.equal(hostedRequests,0,path+' unexpectedly downloaded catalog');
 await h.locator('#tool-form button[type=submit]').click();
 assert.equal(hostedRequests,0,path+' basic calculation unexpectedly downloaded catalog');
}
await h.goto('https://pokemon-5nj.pages.dev/?count=3&team=1,25,150&catalog='+catalogVersion+'');
await h.locator('#result .result-card').first().waitFor({timeout:180000});
assert.deepEqual(await h.locator('#result .result-card strong').allTextContents(),['Bulbasaur','Pikachu','Mewtwo']);
assert.equal(await h.locator('#result .stat-portrait').count(),3);
assert.equal(await h.locator('#result .local-character-image').count(),0);
assert.equal(await h.locator('#legacy-domain-link').getAttribute('href'),'https://critterslate.com/?count=3&team=1,25,150&catalog='+catalogVersion);
assert.equal(hostedRequests,17);assert.ok(workerStarts>0,'Dedicated catalog worker did not start');
await h.goto('https://pokemon-5nj.pages.dev/guess-the-pokemon/');
assert.equal(await h.getByLabel('Quiz clue style').inputValue(),'Text clues');assert.match(await h.title(),/Text & Visual Stats Quiz/);
await h.locator('#tool-form button[type=submit]').click();await h.getByRole('button',{name:'Skip / reveal'}).click();
assert.match(await h.locator('.quiz-feedback').innerText(),/Answer:/);
await h.goto('https://pokemon-5nj.pages.dev/compare-pokemon/?catalog='+catalogVersion+'&compare=1,25,150');await h.locator('.comparison-chart').waitFor();assert.equal(await h.locator('.compare-stat').count(),6);
await h.goto('https://pokemon-5nj.pages.dev/pokemon-wheel/');await h.locator('#wheelSource').selectOption('Catalog pool');await h.locator('#tool-form button[type=submit]').click();await h.getByRole('button',{name:'Skip animation'}).click();await h.locator('.winner-revealed').waitFor();
assert.equal(hostedRequests,17);assert.equal(artRequests,0);
await h.locator('#clear-catalog').click();
await h.locator('#catalog-mode').filter({hasText:'Demo'}).waitFor();
await h.goto('https://pokemon-5nj.pages.dev/');
await h.locator('main[data-tool-ready=true]').waitFor();
assert.match(await h.locator('#catalog-mode').innerText(),/Demo/);
assert.equal(hostedRequests,17);
await hosted.close();
// Test the custom-domain hostname against the exact locally built candidate, not the existing deployment.
const builtInfo=await (await fetch(host+'/build-info.json')).json();
process.env.MAIN_DOMAIN_TEST_SOURCE=host;process.env.EXPECTED_LIVE_SHA=builtInfo.commit;await import('./live-main-domain.mjs');delete process.env.MAIN_DOMAIN_TEST_SOURCE;delete process.env.EXPECTED_LIVE_SHA;
console.log('Legacy domain automatic real data, original visualizations, explicit migration link, zero artwork requests and demo opt-out passed.');
console.log('Browser-local catalog download, cache, cross-page hydration and removal passed. No catalog artifact uploaded.');
}finally{try{await browser?.close();}finally{await server.stop();}}
