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
    await page.locator('#result .detail-action').first().click();assert.ok(await page.locator('dialog[open]').isVisible());assert.equal(await page.locator('.detail-stat').count(),6);await page.keyboard.press('Escape');await page.locator('dialog').waitFor({state:'detached'});assert.equal(await page.locator('dialog').count(),0);
    await page.locator('#result .lock-action').first().click();assert.equal(await page.locator('#lock-count').textContent(),'1 locked');assert.ok(await page.locator('[data-slot="0"] .slot-reroll').isDisabled());
    const original=await page.locator('#result .result-card strong').allTextContents();await page.locator('[data-slot="1"] .slot-reroll').click();const rerolled=await page.locator('#result .result-card strong').allTextContents();assert.equal(rerolled[0],original[0]);assert.notEqual(rerolled[1],original[1]);assert.equal(rerolled[2],original[2]);assert.equal(new Set(rerolled).size,3);
    await page.locator('#tool-form button[type="submit"]').click();assert.equal(await page.locator('[data-slot="0"] strong').textContent(),original[0]);assert.equal(await page.locator('#lock-count').textContent(),'1 locked');
    await page.locator('#result .lock-action').first().click();assert.equal(await page.locator('#lock-count').textContent(),'0 locked');
    await page.locator('[data-directory-group="Play"]').click();assert.equal(await page.locator('.related-card:visible').count(),2);
    await page.locator('[data-directory-group="All"]').click();assert.equal(await page.locator('.related-card:visible').count(),12);
    await page.goto(host+'/?count=3&team=1,2,3');await page.locator('#result .result-card').first().waitFor();assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),['Emberlyn','Brookfin','Fernwhistle']);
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
    await page.waitForFunction(()=>document.querySelector('[data-count="3"]').getAttribute('aria-pressed')==='true'&&document.querySelector('[data-count="6"]').getAttribute('aria-pressed')==='false');
    await page.locator('#tool-form button[type="submit"]').click();
    await page.waitForFunction(()=>document.querySelectorAll('#result .result-card').length===3);
    await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'ui-screenshots/generator-'+width+'.png',fullPage:true});
    await page.goto(host+'/favorite-pokemon-picker/');await page.locator('#tool-form button[type=submit]').click();assert.equal(await page.locator('#result .result-card').count(),8);await page.getByRole('button',{name:'Keep all',exact:true}).click();await page.getByRole('button',{name:'None',exact:true}).click();await page.getByRole('button',{name:'Rank shortlist'}).click();await page.getByRole('button',{name:'Equal preference / tie'}).click();assert.equal(await page.locator('#result table tbody tr').count(),2);assert.equal(await page.locator('.favorite-type-card').count(),18);await page.getByRole('button',{name:'Skip candidate (unranked)'}).click();assert.match(await page.locator('.game-progress').innerText(),/1 unranked/);await page.getByRole('button',{name:'Undo',exact:true}).click();assert.match(await page.locator('.game-progress').innerText(),/0 unranked/);await page.reload();await page.getByRole('button',{name:'Resume saved ranking'}).click();assert.equal(await page.locator('#result table tbody tr').count(),2);
    await page.goto(host+'/guess-the-pokemon/');await page.locator('#tool-form button[type="submit"]').click();await page.locator('.quiz-answers button').first().waitFor();await page.locator('.quiz-tools button').filter({hasText:'Skip / reveal'}).click();assert.ok(await page.locator('.quiz-feedback').isVisible());await page.locator('.quiz-next').click();assert.match(await page.locator('.game-progress strong').textContent(),/Question 2/);
    await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'ui-screenshots/quiz-'+width+'.png',fullPage:true});
    await page.goto(host+'/pokemon-type-calculator/');await page.locator('.matchup-group').first().waitFor();assert.equal(await page.locator('.matchup-group').count(),4);
    await page.locator('#rules').selectOption('Gen I');await page.locator('#first').selectOption('Psychic');await page.locator('#tool-form button[type=submit]').click();assert.match(await page.locator('#result table tbody tr').filter({hasText:'Ghost'}).innerText(),/0×/);
    await page.locator('#rules').selectOption('Gen IX');await page.locator('#first').selectOption('Water');await page.locator('#second').selectOption('Flying');await page.locator('#tera').selectOption('Ground');await page.locator('#tool-form button[type=submit]').click();assert.match(await page.locator('#result table tbody tr').filter({hasText:'Electric'}).innerText(),/0×/);
    await page.locator('#ability').selectOption('Levitate');await page.locator('#tool-form button[type=submit]').click();assert.match(await page.locator('#result table tbody tr').filter({hasText:'Ground'}).innerText(),/0×/);
    await page.locator('#view').selectOption('Team coverage');await page.locator('#tool-form button[type=submit]').click();assert.equal(await page.locator('#result table tbody tr').count(),18);assert.match(await page.locator('#result').innerText(),/Best attack/);
    await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'ui-screenshots/types-'+width+'.png',fullPage:true});
    await page.goto(host+'/random-pokemon-type-generator/');await page.locator('#typeMode').selectOption('Wheel (one type)');assert.equal(await page.locator('#count').isVisible(),false);await page.locator('#tool-form button[type=submit]').click();await page.getByRole('button',{name:'Skip animation'}).click();await page.locator('.wheel-winner.winner-revealed').waitFor();assert.match(await page.locator('.wheel-pool-count').innerText(),/18 equally likely types/);await page.locator('#typeMode').selectOption('Picker');assert.equal(await page.locator('#count').isVisible(),true);await page.locator('#tool-form button[type=submit]').click();assert.equal(await page.locator('#result .result-card').count(),2);await page.goto(host+'/pokemon-breeding-calculator/');await page.locator('#breed-result .breed-metric').first().waitFor();assert.equal(await page.locator('#breed-result .breed-metric').count(),3);await page.locator('#breed-target-5').fill('31');await page.locator('#breed-form button[type=submit]').click();assert.equal(await page.locator('#breed-result .breed-metric strong').first().textContent(),'3.125%');await page.locator('#breed-masuda').check();await page.locator('#breed-charm').check();await page.locator('#breed-form button[type=submit]').click();assert.match(await page.locator('#breed-result').innerText(),/8 rolls/);await page.locator('#breed-iv-game').selectOption('Emerald / DPPt');assert.equal(await page.locator('#breed-item-0').inputValue(),'None');await page.locator('#breed-form button[type=submit]').click();assert.equal(await page.locator('#breed-result .breed-metric').count(),1);assert.match(await page.locator('#breed-result').innerText(),/overwrites possible/);await page.getByText('Advanced: historical nature & regional forms',{exact:true}).click();await page.locator('#nr-game').selectOption('Emerald');await page.locator('#nature-rule-form button[type=submit]').click();assert.match(await page.locator('#nr-result').innerText(),/52%/);await page.locator('#rf-native').selectOption('Galarian');await page.locator('#rf-other').selectOption('Alolan');await page.locator('#regional-rule-form button[type=submit]').click();assert.match(await page.locator('#rf-result').innerText(),/Expected offspring form: Alolan/);await page.locator('#ha-game').selectOption('Black 2 / White 2');await page.locator('#ha-parent').check();await page.locator('#ha-child').check();await page.locator('#hist-shiny-game').selectOption('Gen IV');await page.locator('#hist-masuda').check();await page.locator('#historical-breed-form button[type=submit]').click();assert.equal(await page.locator('#historical-breed-result .breed-metric strong').first().textContent(),'80%');assert.match(await page.locator('#historical-breed-result').innerText(),/5 rolls · base 1\/8192/);await page.locator('#ha-pair').selectOption('Female + Ditto');await page.locator('#historical-breed-form button[type=submit]').click();assert.equal(await page.locator('#historical-breed-result .breed-metric strong').first().textContent(),'0%');await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'ui-screenshots/breeding-'+width+'.png',fullPage:true});
    await page.goto(host+'/pokemon-iv-calculator/');await page.locator('#tool-form button[type="submit"]').click();assert.equal(await page.locator('.iv-grid span').count(),32);
    await page.goto(host+'/compare-pokemon/');await page.locator('#tool-form button[type="submit"]').click();assert.equal(await page.locator('.compare-stat').count(),6);
    const compareLink=await page.getByLabel('Comparison share link').inputValue();await page.goto(compareLink);assert.equal(await page.locator('.compare-stat').count(),6);assert.equal(await page.locator('#creatures input:checked').count(),2);
    await page.goto(host+'/daily-pokemon-guess/');await page.locator('#tool-form button[type=submit]').click();await page.getByRole('button',{name:'Skip / reveal'}).click();await page.getByRole('button',{name:'See results'}).click();await page.getByRole('button',{name:'Copy spoiler-free score'}).waitFor();assert.match(await page.locator('.quiz-score').innerText(),/0 \/ 1/);
    await page.goto(host+'/pokemon-go-evolution-calculator/');await page.locator('#tool-form button[type="submit"]').click();assert.ok(await page.locator('.cp-delta').isVisible());
    await page.goto(host+'/pokemon-wheel/');await page.locator('#tool-form button[type="submit"]').click();await page.locator('.winner-revealed').waitFor();assert.equal(await page.locator('.wheel svg text').count(),6);
    await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'ui-screenshots/wheel-'+width+'.png',fullPage:true});
    assert.deepEqual(errors,[],width+' browser errors');
    await page.close();
  }
  console.log('39 route/viewport combinations and generator UI interactions passed.');
}finally{await browser?.close();server.kill('SIGTERM');}
