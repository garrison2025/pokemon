import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const origin='https://pokemon-5nj.pages.dev',expected=process.env.EXPECTED_LIVE_SHA;
assert.match(expected||'',/^[0-9a-f]{40}$/);
const info=await (await fetch(origin+'/build-info.json?qa='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(20000)})).json();
assert.equal(info.commit,expected);assert.equal(info.routeCount,13);assert.equal(info.ads,false);assert.equal(info.indexing,false);
const paths=['/','/favorite-pokemon-picker/','/pokemon-name-generator/','/pokemon-wheel/','/guess-the-pokemon/','/pokemon-type-calculator/','/random-pokemon-type-generator/','/pokemon-breeding-calculator/','/pokemon-nature-chart/','/pokemon-iv-calculator/','/compare-pokemon/','/pokemon-go-evolution-calculator/','/daily-pokemon-guess/'];
const support=['/about/','/contact/','/credits/','/privacy/','/terms/'];
const report={commit:expected,origin,checkedAt:new Date().toISOString(),devices:[]};
const browser=await chromium.launch({headless:true});
try{
 for(const width of [375,1440]){
 const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];let requests=0;
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().startsWith('https://raw.githubusercontent.com/PokeAPI/pokeapi/'))requests++});
 const go=async p=>{const res=await page.goto(origin+p);assert.equal(res.status(),200,p);return res;};
 const catalog=()=>page.locator('#catalog-mode').filter({hasText:'1,351'}).waitFor({timeout:180000});
 const submit=()=>page.locator('#tool-form button[type=submit]').click();
 const decoded=async selector=>page.waitForFunction(s=>{const a=[...document.querySelectorAll(s)];return a.length>0&&a.every(i=>i.complete&&i.naturalWidth>0)},selector,{timeout:60000});
 await go('/?count=3&team=1,25,150&catalog=local-v2-de6760be38b6');await catalog();await decoded('#result .local-character-image');assert.equal(requests,18);assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),['Bulbasaur','Pikachu','Mewtwo']);assert.equal(await page.title(),'Random Pokémon Generator & Picker | Critter Slate');
 await page.locator('#result .lock-action').first().click();const before=await page.locator('#result .result-card strong').allTextContents();await page.locator('[data-slot="1"] .slot-reroll').click();const after=await page.locator('#result .result-card strong').allTextContents();assert.equal(after[0],before[0]);assert.notEqual(after[1],before[1]);assert.equal(after[2],before[2]);assert.equal(new Set(after).size,3);
 for(const path of paths){const res=await go(path);await catalog();assert.equal(await page.locator('h1').count(),1,path);assert.ok((await page.title()).endsWith(' | Critter Slate'),path);assert.equal(await page.locator('meta[property="og:site_name"]').getAttribute('content'),'Critter Slate');assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);assert.match(res.headers()['x-robots-tag']||'',/noindex/);assert.deepEqual(await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.filter((x,i)=>ids.indexOf(x)!==i)}),[],path+' duplicate IDs');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),path+' overflow at '+width);}
 for(const path of support){await go(path);assert.match(await page.title(),/Critter Slate/);assert.equal(await page.locator('h1').count(),1);}
 await go('/pokemon-iv-calculator/');await catalog();await submit();assert.equal(await page.locator('.iv-number').textContent(),'10 or 31');assert.deepEqual(await page.locator('.iv-grid .possible').allTextContents(),['10','31']);await page.locator('#six-iv-panel summary').click();assert.equal(await page.locator('#six-iv-scroll-hint').isVisible(),width===375);assert.equal(await page.locator('.six-iv-scroll').getAttribute('tabindex'),'0');await page.locator('#six-iv-form button[type=submit]').click();assert.deepEqual(await page.locator('#six-iv-result table td').allTextContents(),Array(6).fill('31'));
 await go('/pokemon-name-generator/');await catalog();await page.getByLabel('Theme',{exact:true}).selectOption('Cute');await page.locator('#nicknameType').selectOption('Fire');await submit();assert.equal(await page.locator('#result .name-card').count(),12);await page.getByRole('button',{name:'Toggle light or dark theme'}).click();assert.equal(await page.getByLabel('Theme',{exact:true}).inputValue(),'Cute');assert.ok(await page.locator('html.dark').count());await page.getByRole('button',{name:'Toggle light or dark theme'}).click();
 await go('/guess-the-pokemon/');await catalog();assert.match(await page.title(),/Picture, Silhouette & Text Quiz/);assert.match(await page.locator('.guide-intro').innerText(),/defaults to pictures/);assert.equal(await page.getByLabel('Quiz clue style').inputValue(),'Picture');await submit();await decoded('.quiz-local-image');await page.getByRole('button',{name:'Skip / reveal'}).click();assert.match(await page.locator('.quiz-feedback').innerText(),/Answer:/);
 await go('/compare-pokemon/?catalog=local-v2-de6760be38b6&compare=1,25,150');await catalog();await decoded('.comparison-media-grid .local-character-image');assert.equal(await page.locator('.comparison-media-grid .local-character-image').count(),3);
 await go('/pokemon-type-calculator/');await catalog();await page.locator('.matchup-group').first().waitFor();assert.equal(await page.locator('.matchup-group').count(),4);
 await go('/pokemon-go-evolution-calculator/');await catalog();await submit();assert.ok(await page.locator('.cp-delta').isVisible());
 assert.equal(requests,18);assert.deepEqual(errors,[]);
 const result={width,toolPages:13,supportPages:5,catalogRequests:requests,ivSummary:'10 or 31',sixIV:true,nicknameTheme:true,quiz:true,teamLockAndReroll:true,comparison:true,type:true,goCP:true,brand:'Critter Slate',noindex:true,pass:true};
 report.devices.push(result);console.log(JSON.stringify(result));await ctx.close();
 }
}finally{await browser.close();await mkdir('qa-output',{recursive:true});await writeFile('qa-output/v60-live.json',JSON.stringify(report,null,2)+'\n');}
