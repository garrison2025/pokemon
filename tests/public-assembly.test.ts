import {siteBrand} from '../src/config/site-brand.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {csv} from '../src/data/catalog-source.mjs';
import {publicReleaseCheck} from '../scripts/public-release-check.mjs';
import {publicToolHtml,publicHeaders,publicSupportHtml,publicSeoGraph} from '../scripts/public-assembly.mjs';
const ledger=JSON.parse(readFileSync('docs/keyword-ledger-v15.json','utf8'));
const manifest=JSON.parse(readFileSync('docs/route-release-manifest.json','utf8'));
Object.assign(manifest,{approval:'pending',productionOrigin:null,rightsContactEmail:null,rightsContactEvidence:null,releaseEvidence:null});for(const r of manifest.routes)Object.assign(r,{publicApproval:false,commercialApproval:false,indexing:false,approvalEvidence:null});
const rights=csv(readFileSync('docs/ASSET_RIGHTS_REGISTER.csv','utf8'));
const day='2026-11-29';
test('synthetic pending decisions reject public candidate',()=>{
 const result=publicReleaseCheck({manifest,ledger,rights,day});
 assert.equal(result.ready,false);assert.ok(result.blockers.length>=3);
});
test('synthetic approval is explicit, never enables advertisements',()=>{
 const m=structuredClone(manifest);
 Object.assign(m,{productionOrigin:'https://example.test',approval:'approved',rightsContactEmail:'contact@example.test',rightsContactEvidence:'TEST ONLY',releaseEvidence:'TEST ONLY'});
 for(const r of m.routes){r.publicApproval=true;r.approvalEvidence='TEST ONLY';r.indexing=r.id==='G01';}
 const reviewed=rights.map(r=>({...r,status:'approved',allowed_public:'true',reviewer:'TEST ONLY',territories:'TEST ONLY',evidence_ref:'TEST ONLY',expires_at:''}));
 const args={manifest:m,ledger,rights:reviewed,day};
 const result=publicReleaseCheck(args);
 assert.equal(result.ready,true);assert.equal(result.plan?.adsEnabled,false);assert.deepEqual(result.plan?.indexable,['https://example.test/']);
 assert.equal(publicReleaseCheck({...args,env:{ENABLE_ADS:'true'}}).ready,false);
 assert.equal(publicReleaseCheck({...args,env:{RELEASE_PROFILE:'commercial'}}).ready,false);
 assert.equal(publicReleaseCheck({...args,manifest:{...m,rightsContactEmail:'bad'}}).ready,false);
 assert.equal(publicReleaseCheck({...args,rights:reviewed.map(r=>r.asset_id==='species'?{...r,status:'pending'}:r)}).ready,false);
 const h='<html><head><meta name="robots" content="noindex,nofollow"><meta name="atlas-static-catalog" content="/data/catalog.json"><meta name="atlas-static-evolution" content="/data/evolution.json"></head><body></body></html>';
 const a=publicToolHtml(h,result.plan!.routes[0]);assert.match(a,/content="index,follow"/);assert.match(a,/rel="canonical" href="https:\/\/example.test\//);
 assert.match(publicToolHtml(h,result.plan!.routes[1]),/content="noindex,follow"/);
 assert.throws(()=>publicToolHtml(h.replace('atlas-static-evolution','missing'),result.plan!.routes[0]));
 const headers=publicHeaders('/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n');assert.doesNotMatch(headers.split('/data/pokemon-*')[0],/X-Robots-Tag/);assert.match(headers,/X-Robots-Tag: noindex, nofollow/);assert.match(headers,/immutable/);assert.match(headers,/nosniff/);
 const contact=publicSupportHtml(readFileSync('src/pages/contact.astro','utf8'),'contact','https://example.test','contact@example.test');assert.match(contact,/mailto:contact@example.test/);assert.doesNotMatch(contact,/not yet configured/);
});

test('production schema uses canonical origin and visible two-item breadcrumb only off home',()=>{
 const sample='<html><head><script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':'WebApplication',name:'Type calculator',description:'Calculate types',offers:{price:0}})+'</script></head><body><h2 id="guide-heading">Guide</h2></body></html>';
 const path='https://example.test/pokemon-type-calculator/';const out=publicSeoGraph(sample,{canonical:path});
 const data=JSON.parse(out.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
 assert.deepEqual(data['@graph'].map((x:any)=>x['@type']),['WebSite','WebPage','WebApplication','BreadcrumbList']);
 assert.equal(data['@graph'][0].name,siteBrand.name);assert.equal(data['@graph'][1].url,path);assert.equal(data['@graph'][3].itemListElement[1].item,path);assert.match(out,/aria-label="Breadcrumb"/);assert.match(out,/aria-current="page">Type calculator/);
 assert.doesNotMatch(publicSeoGraph(sample,{canonical:'https://example.test/'}),/BreadcrumbList/);
});


test('public privacy profile rewrites only data path paragraphs and keeps other protections',()=>{
 const source=readFileSync('src/pages/privacy.astro','utf8');
 const out=publicSupportHtml(source,'privacy','https://example.test','contact@example.test');
 assert.match(out,/This website has no analytics, ads or accounts/);assert.match(out,/versioned main-series catalog loads from this website/);assert.match(out,/Evolution conditions, egg moves and selected form learnsets are requested from this website/);assert.match(out,/Optional local media files are never uploaded/);assert.match(out,/child-directed treatment/);assert.match(out,/Share links can contain/);assert.doesNotMatch(out,/automatically requests 17 pinned/);assert.throws(()=>publicSupportHtml(source.replace('id="catalog-network-policy"','id="wrong"'),'privacy','https://example.test','contact@example.test'));
});
