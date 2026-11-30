import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm,access,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {csv} from '../src/data/catalog-source.mjs';
import {publicReleaseCheck} from '../scripts/public-release-check.mjs';
import {adsenseVerificationConfig,addAdSenseVerification} from '../scripts/adsense-verification.mjs';
import {assemblePublicCandidate} from '../scripts/assemble-public-candidate.mjs';
import {staticSponsorConfig,addStaticSponsor} from '../scripts/static-sponsorship.mjs';
import {verifyPublic} from '../scripts/verify-public.mjs';
import {addApprovedMedia} from '../scripts/approved-media.mjs';
import {serveStaticReview} from '../scripts/serve-static-catalog-review.mjs';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const manifest=await read('docs/route-release-manifest.json'),ledger=await read('docs/keyword-ledger-v15.json');
const required=new Set(manifest.routes.flatMap(r=>r.assets));
const rights=csv(await readFile('docs/ASSET_RIGHTS_REGISTER.csv','utf8')).map(r=>required.has(r.asset_id)?{...r,status:'approved',allowed_public:'true',reviewer:'TEST ONLY',territories:'TEST ONLY',evidence_ref:'TEST ONLY',expires_at:''}:r);
Object.assign(manifest,{productionOrigin:'https://example.test',approval:'approved',rightsContactEmail:'contact@example.test',rightsContactEvidence:'TEST ONLY',releaseEvidence:'TEST ONLY'});
for(const r of manifest.routes)Object.assign(r,{publicApproval:true,commercialApproval:false,approvalEvidence:'TEST ONLY',indexing:['G01','G06'].includes(r.id)});
const decision=publicReleaseCheck({manifest,ledger,rights,day:'2026-11-29',env:{}});
assert.equal(decision.ready,true,decision.blockers.join('; '));
const dir=await mkdtemp(join(tmpdir(),'atlas-public-qa-')),stage=join(dir,'site');
let server,browser;
try{
 const data=await assemblePublicCandidate({decision,review:resolve('.private-static-review'),stage});
 const provenance=await read(join(stage,'data','provenance.json'));assert.equal(provenance.catalog.sha256,data.sha256);assert.equal(provenance.evolution.sha256,data.evolution.sha256);assert.equal(provenance.eggMoves.sha256,data.eggMoves.sha256);assert.equal(provenance.learnsets.sha256,data.learnsets.sha256);assert.equal(provenance.learnsets.forms,1351);assert.equal(provenance.pin,data.pin);
 assert.match(await readFile(join(stage,'credits/index.html'),'utf8'),/href="\/data\/provenance.json"/);
 const verification=adsenseVerificationConfig({ADSENSE_PUBLISHER_ID:'pub-1234567890123456'});await addAdSenseVerification(stage,verification);
 const info=await read(join(stage,'build-info.json'));
 assert.equal(info.profile,'public');assert.equal(info.ads,false);assert.equal(info.indexing,true);
 assert.equal(info.origin,decision.origin);
 for(const item of [data,data.evolution,data.eggMoves]){
  assert.equal(createHash('sha256').update(await readFile(join(stage,item.url))).digest('hex'),item.sha256);
 }
 assert.equal(info.catalogSha256,data.sha256);assert.equal(info.evolutionSha256,data.evolution.sha256);assert.equal(info.eggMoveSha256,data.eggMoves.sha256);
 for(const route of decision.plan.routes){
  const html=await readFile(join(stage,route.url,'index.html'),'utf8');
  assert.ok(html.includes('rel="canonical" href="'+route.canonical+'"'));
  assert.ok(html.includes('property="og:url" content="'+route.canonical+'"'));const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];assert.equal(graph.find(x=>x['@type']==='WebPage').url,route.canonical);assert.equal(graph.find(x=>x['@type']==='WebSite').url,decision.origin+'/');assert.equal(graph.find(x=>x['@type']==='WebApplication').url,route.canonical);if(route.url!=='/')assert.equal(graph.find(x=>x['@type']==='BreadcrumbList').itemListElement[1].item,route.canonical);
  assert.ok(html.includes('name="robots" content="'+(route.indexReady?'index,follow':'noindex,follow')+'"'));
  assert.doesNotMatch(html,/googlesyndication|adsterra|google-analytics\.com/);
 }
 const sitemap=await readFile(join(stage,'sitemap.xml'),'utf8');
 assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]).sort(),decision.plan.indexable.slice().sort());
 assert.match(await readFile(join(stage,'robots.txt'),'utf8'),/Sitemap: https:\/\/example.test\/sitemap.xml/);
 assert.match(await readFile(join(stage,'contact/index.html'),'utf8'),/mailto:contact@example.test/);
 assert.match(await readFile(join(stage,'privacy/index.html'),'utf8'),/no analytics, ads or accounts/);
 await assert.rejects(access('dist/data'));await assert.rejects(access('dist/sitemap.xml'));await assert.rejects(access('dist/ads.txt'));
 const service=await serveStaticReview(0,stage);server=service.server;const origin=service.origin;
 const report=await verifyPublic({origin,decision,expectedCommit:info.commit,adsense:verification});
 assert.ok(report.pass,JSON.stringify(report.rows.filter(r=>!r.pass)));
 console.log('Public HTTP verifier passed '+report.rows.length+' checks against isolated production candidate.');
 const badCommit=await verifyPublic({origin,decision,expectedCommit:'0'.repeat(40),adsense:verification});
 assert.equal(badCommit.pass,false);assert.equal(badCommit.rows.find(r=>r.path==='/build-info.json').pass,false);
 assert.equal(provenance.catalog.quality.abilities.recorded,1342);
 assert.equal(provenance.catalog.quality.abilities.defaultSpeciesMissing,0);
 const ads=await fetch(origin+'/ads.txt');assert.equal(ads.status,200);assert.equal(await ads.text(),verification.adsTxt);
 const provenanceResponse=await fetch(origin+'/data/provenance.json');assert.match(provenanceResponse.headers.get('x-robots-tag'),/noindex/);assert.doesNotMatch(provenanceResponse.headers.get('cache-control'),/immutable/);
 const home=await fetch(origin+'/');assert.equal(home.status,200);assert.equal(home.headers.get('x-robots-tag'),null);assert.ok(home.headers.get('content-security-policy'));assert.match(await home.text(),/google-adsense-account/);
 const asset=await fetch(origin+data.url);assert.equal(asset.status,200);assert.match(asset.headers.get('cache-control'),/immutable/);assert.match(asset.headers.get('x-robots-tag'),/noindex/);
 assert.equal((await fetch(origin+'/missing-page/')).status,404);
 browser=await chromium.launch({headless:true});const page=await browser.newPage();const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url());});
 await page.goto(origin+'/');await page.locator('#clear-catalog').waitFor({timeout:60000});await page.locator('#result .result-card').first().waitFor();
 assert.equal(await page.locator('#eligible-count').textContent(),'1025');
 await page.goto(origin+'/?count=3&team=1,25,150&catalog=local-v2-de6760be38b6');
 await page.waitForFunction(()=>document.querySelectorAll('#result .result-card').length===3);
 assert.deepEqual(await page.locator('#result .result-card strong').allTextContents(),['Bulbasaur','Pikachu','Mewtwo']);
 await page.locator('#result .detail-action').first().click();await page.getByRole('button',{name:'Load evolution conditions'}).click();await page.locator('.evolution-rule').first().waitFor();assert.match(await page.locator('.evolution-rule-list').innerText(),/Minimum level: 16/);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 const sponsorDecision=structuredClone(decision);
 sponsorDecision.plan.routes.find(r=>r.id==='G06').commercialReady=true;
 const fixture={name:'Synthetic advertisement',text:'Layout test only; not an actual sponsor.',url:'https://www.iana.org/domains/reserved',routes:['G06'],evidence:'Synthetic QA fixture — never deployed'};
 const sponsor=staticSponsorConfig(JSON.stringify(fixture),sponsorDecision);
 await addStaticSponsor(stage,sponsor,sponsorDecision);
 const sponsorReport=await verifyPublic({origin,decision:sponsorDecision,expectedCommit:info.commit,adsense:verification,sponsor});
 assert.ok(sponsorReport.pass,JSON.stringify(sponsorReport.rows.filter(r=>!r.pass)));
 await page.goto(origin+'/pokemon-type-calculator/');
 const ad=page.locator('[data-static-sponsor]');await ad.waitFor();
 assert.equal(await ad.count(),1);assert.equal(await ad.locator('a').getAttribute('referrerpolicy'),'no-referrer');
 for(const width of [360,390,768,1280]){
  await page.setViewportSize({width,height:900});const rect=await ad.boundingBox();assert.ok(rect&&rect.x>=0&&rect.x+rect.width<=width+1);
 }
 await page.goto(origin+'/guess-the-pokemon/');assert.equal(await page.locator('[data-static-sponsor]').count(),0);
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 assert.match(await readFile(join(stage,'privacy/index.html'),'utf8'),/No sponsor scripts, tracking pixels/);
 const pack=join(dir,'synthetic-media');await mkdir(pack);const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAATUlEQVR4nGNgGGjAiEtCsWrff2T+/TYnrGoxBNE1ogN0g5hI0YxNDRMuhcQCuAHE2I5NLfVcMPAG4IpnbABZLXW9QIwr0NVQnJQHHgAAtBEcFuW2hQYAAAAASUVORK5CYII=','base64');const hash=createHash('sha256').update(png).digest('hex');for(const id of [1,25])await writeFile(join(pack,id+'.png'),png);await writeFile(join(pack,'manifest.json'),JSON.stringify({schema:1,evidence:'Synthetic QA pixels only',files:[1,25].map(id=>({id,kind:'image',file:id+'.png',sha256:hash}))}));
 await assert.rejects(addApprovedMedia({stage,packDir:pack,rights,decision}),/rights/);
 const mediaRights=rights.map(r=>r.asset_id==='sprites'?{...r,status:'approved',allowed_public:'true',allowed_commercial:'true',allowed_transform:'true',evidence_ref:'Synthetic test only',reviewer:'Synthetic test only',territories:'Synthetic test only',license_or_basis:'Original synthetic pixels'}:r);
 const media=await addApprovedMedia({stage,packDir:pack,rights:mediaRights,decision});assert.equal(media.counts.image,2);
 const mediaService=await serveStaticReview(0,stage);try{const mediaReport=await verifyPublic({origin:mediaService.origin,decision:sponsorDecision,expectedCommit:info.commit,adsense:verification,sponsor});assert.ok(mediaReport.pass,JSON.stringify(mediaReport.rows.filter(r=>!r.pass)));}finally{mediaService.server.close();}
 await page.goto(origin+'/?count=3&team=1,25,150&catalog=local-v2-de6760be38b6');await page.waitForFunction(()=>document.querySelectorAll('.local-character-image').length===2);assert.equal(await page.locator('.local-character-image').first().getAttribute('src'),'/media/'+hash+'.png');
 await page.goto(origin+'/guess-the-pokemon/');await page.waitForFunction(()=>document.querySelector('.local-media-panel summary')?.textContent?.includes('site media available'));assert.equal(await page.locator('.local-media-panel').getAttribute('open'),'');await page.getByLabel('Quiz clue style').selectOption('Picture');await page.locator('#tool-form button[type=submit]').click();await page.locator('.quiz-local-image').waitFor();assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 console.log('Static sponsorship QA passed: one approved calculator, no game placements, four viewport widths, no third-party requests.');
 console.log('Public candidate QA passed: 13 pages, exact selective sitemap, headers, data hashes, contact and privacy, first-visit catalog, exact shared team, evolution and zero external main-series requests. TEST ONLY approvals; no deployment.');
}finally{await browser?.close();server?.close();await rm(dir,{recursive:true,force:true});}
