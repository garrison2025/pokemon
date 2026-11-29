import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const host='http://127.0.0.1:4324',server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4324'],{stdio:'inherit'});
let browser;
try{for(let i=0;i<90;i++){try{if((await fetch(host)).ok)break}catch{}if(i===89)throw Error('Preview failed');await new Promise(r=>setTimeout(r,500));}
browser=await chromium.launch();const page=await browser.newPage({viewport:{width:390,height:900}});const errors=[];let requests=0;page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().startsWith('https://pogoapi.net/'))requests++});
await page.goto(host+'/pokemon-go-evolution-calculator/');assert.equal(requests,0);
await page.locator('#go-load').click();await page.locator('#go-loaded').waitFor({timeout:90000});assert.equal(requests,2);
await page.locator('#go-search').fill('Bulbasaur');await page.locator('#go-from').selectOption('1:Normal');await page.locator('#go-to').selectOption('2:Normal');assert.match(await page.locator('#go-branch').innerText(),/25/);
await page.locator('#go-level').fill('20');for(let i=0;i<3;i++)await page.locator('#go-iv-'+i).fill('15');await page.locator('#go-form button[type=submit]').click();const cp=Math.floor(166*Math.sqrt(158)*Math.sqrt(170)*.597400009632110**2/10);assert.equal(await page.locator('.go-cp-value').textContent(),String(cp));
await page.reload();await page.locator('#go-load').click();await page.locator('#go-loaded').waitFor();assert.equal(requests,2);
await page.locator('#go-clear').click();assert.ok(await page.locator('#go-load').isVisible());assert.equal(await page.locator('#go-loaded').isVisible(),false);assert.deepEqual(errors,[]);console.log('GO source, evolution CP, cache, clear passed.');
}finally{await browser?.close();server.kill('SIGTERM')}
