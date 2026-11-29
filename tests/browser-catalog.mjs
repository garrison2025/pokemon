import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const host='http://127.0.0.1:4323';
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4323'],{stdio:'inherit'});
let browser;
try{for(let i=0;i<90;i++){try{if((await fetch(host)).ok)break}catch{}if(i===89)throw Error('Preview failed');await new Promise(r=>setTimeout(r,500));}
browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1280,height:900}});const page=await context.newPage();const errors=[];let downloads=0;page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().startsWith('https://raw.githubusercontent.com/'))downloads++});
await page.goto(host+'/');await page.locator('#load-catalog').waitFor();assert.equal(downloads,0);
await page.locator('#load-catalog').click();await page.locator('#clear-catalog').waitFor({timeout:180000});
assert.equal(downloads,13);assert.equal(await page.locator('#eligible-count').textContent(),'1025');assert.match(await page.locator('#catalog-mode').textContent(),/1,351/);
await page.goto(host+'/?count=3&team=1,25,150&catalog=local-v2-de6760be38b6');await page.waitForFunction(()=>document.querySelectorAll('#result .result-card').length===3);assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),['Bulbasaur','Pikachu','Mewtwo']);assert.equal(await page.locator('#generation option').count(),10);assert.equal(await page.locator('#forms option').count(),6);assert.equal(downloads,13);
await page.locator('#result .detail-action').first().click();await page.getByRole('button',{name:'Load evolution conditions'}).click();await page.locator('.evolution-rule').first().waitFor({timeout:90000});assert.match(await page.locator('.evolution-rule-list').innerText(),/Ivysaur/);assert.match(await page.locator('.evolution-rule-list').innerText(),/Minimum level: 16/);assert.equal(downloads,21);await page.keyboard.press('Escape');
await page.goto(host+'/pokemon-iv-calculator/');await page.locator('#ivSpecies').selectOption('Bulbasaur');await page.locator('#ivStat').selectOption('Attack');assert.equal(await page.locator('#base').inputValue(),'49');await page.locator('#observations').fill('100, 134, 0');await page.locator('#nature').selectOption('1');await page.locator('#tool-form button[type="submit"]').click();assert.equal(await page.locator('.iv-grid .possible').count(),1);assert.equal(await page.locator('.iv-grid .possible').textContent(),'31');
await page.goto(host+'/compare-pokemon/');await page.locator('#creature-search').fill('Mewtwo');await page.locator('#creatures input[value="Mewtwo"]').check();await page.locator('#tool-form button[type="submit"]').click();await page.locator('.comparison-chart').waitFor();assert.equal(await page.locator('.compare-stat').count(),6);
await page.locator('#clear-catalog').click();await page.locator('#load-catalog').waitFor();assert.equal(await page.locator('#creatures input').count(),12);assert.equal(downloads,21);assert.deepEqual(errors,[]);
console.log('Browser-local catalog download, cache, cross-page hydration and removal passed. No catalog artifact uploaded.');
}finally{await browser?.close();server.kill('SIGTERM');}
