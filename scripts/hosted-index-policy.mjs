import assert from 'node:assert/strict';
import {indexPolicy} from '../src/config/index-policy.mjs';
export function assertHostedIndexInfo(info){
 assert.equal(info.schema,1);assert.equal(info.routeCount,13);assert.equal(info.ads,false);
 assert.equal(typeof info.indexing,'boolean');
 if(info.indexing){assert.equal(info.profile,'indexed-reference');assert.equal(info.indexOrigin,indexPolicy.origin);}
 else{assert.equal(info.profile,'private-preview');assert.equal(info.indexOrigin,undefined);}
}
export function assertHostedIndexPage(info,origin,path,header,html){
 const indexed=info.indexing&&origin===indexPolicy.origin;
 const robots=html.match(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i)?.[1];
 assert.ok(robots,'Missing HTML robots: '+path);
 if(info.indexing){
  assert.equal(robots,'index,follow','Unexpected shared HTML robots: '+path);
  assert.ok(html.includes('rel="canonical" href="'+new URL(path,indexPolicy.origin).href+'"'),'Wrong canonical: '+path);
 }else assert.match(robots,/\bnoindex\b/i);
 if(indexed)assert.doesNotMatch(header||'',/\b(?:noindex|none|nofollow)\b/i,'HTTP still blocks indexing: '+path);
 else assert.match(header||'',/\bnoindex\b/i,'Missing legacy/preview HTTP noindex: '+path);
}
export function assertHostedSitemap(xml,paths){
 const actual=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]).sort();
 assert.deepEqual(actual,paths.map(p=>new URL(p,indexPolicy.origin).href).sort());
}
