import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolveAny} from 'node:dns/promises';
import {siteBrand} from '../src/config/site-brand.mjs';
const expected=process.env.EXPECTED_LIVE_SHA;assert.match(expected||'',/^[a-f0-9]{40}$/);
const {routes}=JSON.parse(await readFile('docs/route-release-manifest.json','utf8'));
const results=[];const get=url=>fetch(url,{cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(20000)});
for(const origin of [siteBrand.confirmedOrigin,siteBrand.previewOrigin]){
 const info=await (await get(origin+'/build-info.json?seo='+Date.now())).json();assert.equal(info.commit,expected);assert.equal(info.indexing,false);assert.equal(info.ads,false);
 const titles=new Set(),descriptions=new Set(),rows=[];
 for(const route of routes){
  const r=await get(origin+route.url);assert.equal(r.status,200);assert.match(r.headers.get('x-robots-tag')||'',/noindex/i);assert.doesNotMatch(r.headers.get('content-security-policy')||'',/PokeAPI\/sprites/i);
  const html=await r.text();const title=html.match(/<title>(.*?)<\/title>/)?.[1],desc=html.match(/<meta name="description" content="([^"]+)"/)?.[1];assert.ok(title&&desc);assert.ok(!titles.has(title)&&!descriptions.has(desc));titles.add(title);descriptions.add(desc);
  assert.equal([...html.matchAll(/<h1\b/g)].length,1);assert.match(html,/id="method-heading"/);assert.match(html,/id="method-sources"/);assert.match(html,/name="twitter:title"/);assert.match(html,/name="twitter:description"/);
  for(const key of ['Inputs','Method','Results','Limitations'])assert.ok(html.includes('<dt>'+key+'</dt>'));
  if(route.id==='G09'){const chart=html.match(/<section[^>]*aria-labelledby="nature-reference-heading"[^>]*>([\s\S]*?)<\/section>/)?.[1];assert.equal([...chart.matchAll(/<th scope="row">/g)].length,25);}
  rows.push({path:route.url,status:r.status,title,method:true,pass:true});
 }
 const robots=await (await get(origin+'/robots.txt')).text();assert.doesNotMatch(robots,/Sitemap:/i);
 const missing=await get(origin+'/__seo-qa-missing__/');assert.equal(missing.status,404);
 results.push({origin,commit:expected,rows,uniqueTitles:titles.size,uniqueDescriptions:descriptions.size,noindex:true,pass:true});
}
const www={host:'www.critterslate.com',pass:false};
try{www.dns=await resolveAny(www.host);const r=await get('https://'+www.host+'/pokemon-nature-chart/?check=seo');www.status=r.status;www.location=r.headers.get('location');www.pass=r.status===301&&www.location==='https://critterslate.com/pokemon-nature-chart/?check=seo';}catch(e){www.error=String(e.message||e);}
const report={scope:'Actual hosted HTML, not index or citation evidence',results,www};
await mkdir('qa-output',{recursive:true});await writeFile('qa-output/v69-live-seo.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
