import assert from 'node:assert/strict';
import {resolve4,resolve6,resolveMx,resolveTxt} from 'node:dns/promises';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const origin='https://critterslate.com',expected=process.env.EXPECTED_LIVE_SHA;
const safe=async f=>{try{return await f()}catch(e){return {error:e.code||e.message}}};
const report={scope:'Actual public deployment, DNS and browser evidence. No private search account, dashboard or physical-device claim.',expected};
await mkdir('qa-output',{recursive:true});
try{
 const info=await (await fetch(origin+'/build-info.json?qa='+Date.now(),{cache:'no-store'})).json();assert.equal(info.commit,expected);assert.equal(info.indexing,true);assert.equal(info.ads,false);report.identity=info;
 report.dns={wwwA:await safe(()=>resolve4('www.critterslate.com')),wwwAAAA:await safe(()=>resolve6('www.critterslate.com')),mx:await safe(()=>resolveMx('critterslate.com')),googleVerificationPresent:await safe(async()=> (await resolveTxt('critterslate.com')).some(row=>row.join('').startsWith('google-site-verification=')))};
 report.wwwRedirect=await safe(async()=>{const path='/pokemon-type-calculator/?qa=redirect';const r=await fetch('https://www.critterslate.com'+path,{redirect:'manual',signal:AbortSignal.timeout(12000)});return {status:r.status,location:r.headers.get('location'),pass:r.status===301&&r.headers.get('location')===origin+path};});
 const browser=await chromium.launch({headless:true});
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const page=await ctx.newPage();const analytics=[],violations=[];
  ctx.on('request',r=>{if(/cloudflareinsights|google-analytics|googlesyndication|doubleclick|adsterra/.test(r.url()))analytics.push({origin:new URL(r.url()).origin,type:r.resourceType()});});
  await page.addInitScript(()=>{window.__qaViolations=[];document.addEventListener('securitypolicyviolation',e=>{if(/cloudflareinsights|google-analytics|googlesyndication|doubleclick|adsterra/.test(e.blockedURI))window.__qaViolations.push({blocked:e.blockedURI,directive:e.violatedDirective});});});
  const res=await page.goto(origin+'/pokemon-nature-chart/');assert.equal(res.status(),200);
  await page.locator('main[data-tool-ready=true]').waitFor();await page.locator('#tool-form button[type=submit]').click();
  report.analytics={attempts:analytics,violations:await page.evaluate(()=>window.__qaViolations),scriptTags:await page.locator('script[src*="cloudflareinsights"]').count(),csp:res.headers()['content-security-policy'],note:'Cloudflare host-side automatic injection may still be present. CSP must remain restrictive.'};
  assert.match(report.analytics.csp,/script-src 'self'(?:;|$)/);assert.doesNotMatch(report.analytics.csp,/cloudflareinsights|googlesyndication|google-analytics/);
  await page.goto(origin+'/privacy/');assert.match(await page.locator('main').innerText(),/does not include advertising or analytics SDKs/);await page.goto(origin+'/contact/');assert.equal(await page.locator('a[href="mailto:contact@critterslate.com"]').count(),1);
  await ctx.close();
 }finally{await browser.close();}
}finally{await writeFile('qa-output/operations-live.json',JSON.stringify(report,null,2));console.log('V75 OPERATIONS '+JSON.stringify(report));}
