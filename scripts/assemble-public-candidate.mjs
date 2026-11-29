// Shared production-candidate assembly. Used by the explicit build and isolated integration QA.
import {cp,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {draftMetadata} from './launch-plan.mjs';
import {publicToolHtml,publicHeaders,publicSupportHtml} from './public-assembly.mjs';
export async function assemblePublicCandidate({decision,review,stage}){
 assert.equal(decision.ready,true);
 const data=JSON.parse(await readFile(join(review,'manifest.json'),'utf8'));
 assert.equal(data.records,1351);assert.equal(data.evolution.rules,702);
 await cp(join(review,'site'),stage,{recursive:true});
 for(const route of decision.plan.routes){
  const file=join(stage,route.url,'index.html');
  const html=publicToolHtml(await readFile(file,'utf8'),route);
  assert.ok(html.includes('href="'+route.canonical+'"'));assert.doesNotMatch(html,/googlesyndication|adsterra|google-analytics\.com|PokeAPI\/sprites/i);
  await writeFile(file,html);
 }
 for(const page of ['about','contact','credits','terms','privacy']){
  const file=join(stage,page,'index.html');
  await writeFile(file,publicSupportHtml(await readFile(file,'utf8'),page,decision.origin,decision.contactEmail));
 }
 const headers=publicHeaders(await readFile(join(stage,'_headers'),'utf8'));
 await writeFile(join(stage,'_headers'),headers+'  X-Robots-Tag: noindex, nofollow\n');
 const {xml}=draftMetadata(decision.plan);
 await writeFile(join(stage,'sitemap.xml'),xml);
 // Keep non-indexable HTML crawlable so crawlers can observe its noindex directive.
 await writeFile(join(stage,'robots.txt'),'User-agent: *\nDisallow:\n'+(decision.plan.indexable.length?'Sitemap: '+decision.origin+'/sitemap.xml\n':''));
 const info=JSON.parse(await readFile(join(stage,'build-info.json'),'utf8'));
 await writeFile(join(stage,'build-info.json'),JSON.stringify({...info,profile:'public',origin:decision.origin,indexing:decision.plan.indexable.length>0,ads:false,catalogSha256:data.sha256,evolutionSha256:data.evolution.sha256},null,2)+'\n');

 return data;
}
