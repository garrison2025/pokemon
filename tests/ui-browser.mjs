import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const host='http://127.0.0.1:4321';
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4321'],{stdio:'inherit'});
let browser;
try{
  for(let i=0;i<60;i++){try{if((await fetch(host)).ok)break}catch{}if(i===59)throw Error('Preview did not start');await new Promise(r=>setTimeout(r,500));}
  browser=await chromium.launch({headless:true});
  await mkdir('ui-screenshots',{recursive:true});
  const paths=['/','/favorite-pokemon-picker/','/pokemon-name-generator/','/pokemon-wheel/','/guess-the-pokemon/','/pokemon-type-calculator/','/random-pokemon-type-generator/','/pokemon-breeding-calculator/','/pokemon-nature-chart/','/pokemon-iv-calculator/','/compare-pokemon/','/pokemon-go-evolution-calculator/','/daily-pokemon-guess/'];
  for(const width of [1440,390,320]){
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    for(const path of paths){
      const response=await page.goto(host+path);assert.equal(response.status(),200,path);
      await page.locator('h1').waitFor({state:'visible'});
      assert.equal(await page.locator('h1').count(),1,path);
      assert.ok(await page.locator('#tool-form').isVisible(),path);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),width+' horizontal overflow '+path);
    }
    await page.goto(host+'/');
    await page.locator('#result .result-card').first().waitFor();
    assert.equal(await page.locator('#eligible-count').textContent(),'12');
    assert.equal(await page.locator('#lineup-count').textContent(),'3 / 3');
    assert.equal(await page.locator('#result .fixture-portrait').count(),3);
    await page.locator('#result .lock-action').first().click();assert.equal(await page.locator('#lock-count').textContent(),'1 locked');
    await page.locator('#result .lock-action').first().click();assert.equal(await page.locator('#lock-count').textContent(),'0 locked');
    await page.locator('[data-directory-group="Play"]').click();assert.equal(await page.locator('.related-card:visible').count(),2);
    await page.locator('[data-directory-group="All"]').click();assert.equal(await page.locator('.related-card:visible').count(),12);
    await page.locator('[data-count="1"]').click();assert.equal(await page.locator('#count').inputValue(),'1');
    await page.locator('#tool-form button[type="submit"]').click();
    await page.waitForFunction(()=>document.querySelectorAll('#result .result-card').length===1);
    await page.locator('[data-count="6"]').click();
    await page.locator('#tool-form button[type="submit"]').click();
    await page.waitForFunction(()=>document.querySelectorAll('#result .result-card').length===6);
    await page.locator('#advanced-toggle').click();assert.equal(await page.locator('#advanced-toggle').getAttribute('aria-expanded'),'true');assert.ok(await page.locator('#seed').isVisible());
    await page.locator('#advanced-toggle').click();assert.equal(await page.locator('#seed').isVisible(),false);
    await page.locator('#menu-toggle').click();assert.ok(await page.locator('#tool-nav').isVisible());
    await page.locator('#nav-filter').fill('IV calculator');assert.equal(await page.locator('#tool-nav .nav-link:visible').count(),1);
    await page.keyboard.press('Escape');assert.equal(await page.locator('#tool-nav').isVisible(),false);
    await page.locator('#theme').click();assert.ok(await page.locator('html.dark').count());await page.locator('#theme').click();
    await page.locator('#tool-form button[type="reset"]').click();assert.equal(await page.locator('#count').inputValue(),'3');
    await page.locator('#tool-form button[type="submit"]').click();
    await page.waitForFunction(()=>document.querySelectorAll('#result .result-card').length===3);
    await page.screenshot({path:'ui-screenshots/generator-'+width+'.png',fullPage:true});
    assert.deepEqual(errors,[],width+' browser errors');
    await page.close();
  }
  console.log('39 route/viewport combinations and generator UI interactions passed.');
}finally{await browser?.close();server.kill('SIGTERM');}
