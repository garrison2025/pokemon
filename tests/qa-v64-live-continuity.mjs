import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {catalogVersion,coverage} from '../src/data/catalog-version.mjs';
const origin='https://pokemon-5nj.pages.dev';
const browser=await chromium.launch({headless:true});const results=[];
try{
 for(const width of [375,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await ctx.addInitScript(({v})=>{if(!location.origin.startsWith('https://pokemon-5nj.pages.dev'))return;const root='atlas:v1:G01:'+v;localStorage.setItem(root,JSON.stringify(['Legacy saved result']));localStorage.setItem(root+':saved-teams',JSON.stringify([location.origin+'/?count=3&team=1,25,150&catalog='+v]));localStorage.setItem('atlas:catalog:v2.1:aaaaaaaaaaaa','disposable old cache');},{v:catalogVersion});
  const url=origin+'/?count=3&team=1,25,150&catalog='+catalogVersion;
  await page.goto(url);await page.locator('#catalog-mode').filter({hasText:coverage.records.toLocaleString('en-US')}).waitFor({timeout:180000});
  await page.getByText('Saved teams',{exact:true}).waitFor({timeout:60000});
  await page.waitForFunction(()=>document.querySelector('#history')?.textContent?.includes('Legacy saved result'),null,{timeout:60000});
  assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),['Bulbasaur','Pikachu','Mewtwo']);
  assert.match(await page.locator('#history').textContent(),/Legacy saved result/);
  const persisted=await page.evaluate(()=>({history:localStorage.getItem('atlas:v1:G01:real'),teams:localStorage.getItem('atlas:v1:G01:real:saved-teams'),stale:localStorage.getItem('atlas:catalog:v2.1:aaaaaaaaaaaa')}));
  assert.equal(JSON.parse(persisted.history)[0],'Legacy saved result');assert.equal(JSON.parse(persisted.teams).length,1);assert.equal(persisted.stale,null);
  await page.goto(origin+'/?count=3&team=1,25,150&catalog=local-v2-ffffffffffff');
  await page.waitForFunction(()=>document.querySelector('#message')?.textContent?.includes('unsupported catalog version'),null,{timeout:60000});
  assert.match(await page.locator('#message').textContent(),/unsupported catalog version/);assert.equal(await page.locator('#result .result-card').count(),0);
  assert.deepEqual(errors,[]);results.push({width,exactIds:true,legacyHistory:true,legacySavedTeam:true,cachePruned:true,unknownVersionRejected:true,pass:true});
  await ctx.close();
 }
 console.log(JSON.stringify({commit:process.env.EXPECTED_LIVE_SHA,results}));
}finally{await browser.close();await mkdir('qa-output',{recursive:true});await writeFile('qa-output/v64-live-continuity.json',JSON.stringify({commit:process.env.EXPECTED_LIVE_SHA,results},null,2)+'\n');}
