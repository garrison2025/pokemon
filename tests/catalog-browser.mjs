import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const data=JSON.parse(await readFile('src/data/local-catalog.json','utf8'));
const host='http://127.0.0.1:4322';
const server=spawn('npm',['run','dev:local','--','--port','4322'],{stdio:'inherit'});
let browser;
try{for(let i=0;i<90;i++){try{if((await fetch(host)).ok)break}catch{}if(i===89)throw Error('Local dev failed');await new Promise(r=>setTimeout(r,500));}
browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(host+'/?count=3&team=1,25,150&catalog=local-v2-'+data.pin.slice(0,12));await page.locator('#result .result-card').first().waitFor();
assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),['Bulbasaur','Pikachu','Mewtwo']);
assert.equal(Number(await page.locator('#eligible-count').textContent()),data.records.filter(r=>r.isDefault).length);
await page.locator('#result .detail-action').first().click();assert.ok(await page.locator('dialog').isVisible());assert.match(await page.locator('dialog').innerText(),/Base stat total: 318/);await page.keyboard.press('Escape');
await page.locator('#generation').selectOption('9');assert.equal(Number(await page.locator('#eligible-count').textContent()),data.records.filter(r=>r.isDefault&&r.generation===9).length);
await page.locator('#tool-form button[type="submit"]').click();assert.equal(await page.locator('#result .result-card').count(),3);assert.equal(await page.locator('#result .fixture-portrait').count(),0);
await page.goto(host+'/?count=1&forms=Regional&speciesSearch=Raichu');await page.locator('#result .result-card').first().waitFor();assert.match(await page.locator('#result .result-card strong').textContent(),/Raichu/);assert.equal(Number(await page.locator('#eligible-count').textContent()),data.records.filter(r=>r.category==='Regional'&&r.name.includes('Raichu')).length);await page.locator('#result .detail-action').first().click();assert.match(await page.locator('dialog').innerText(),/Egg groups/);assert.match(await page.locator('dialog').innerText(),/Species evolution relationships/);await page.keyboard.press('Escape');
await page.goto(host+'/compare-pokemon/');await page.locator('#creature-search').fill('Mewtwo');assert.ok(await page.locator('#creatures label:visible').count()<=8);await page.locator('#creatures input[value="Mewtwo"]').check();await page.locator('#tool-form button[type="submit"]').click();await page.locator('.comparison-chart').waitFor();assert.equal(await page.locator('.compare-stat').count(),6);
await page.goto(host+'/pokemon-breeding-calculator/');await page.locator('#parentA').selectOption('Bulbasaur');await page.locator('#parentB').selectOption('Bulbasaur');await page.locator('#tool-form button[type="submit"]').click();assert.match(await page.locator('#result').innerText(),/Potentially compatible/);
assert.deepEqual(errors,[]);console.log('Local catalog browser checks passed; no screenshots or real-data artifact uploaded.');
}finally{await browser?.close();server.kill('SIGTERM');}
