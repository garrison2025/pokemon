// Shared production-candidate assembly. Used by the explicit build and isolated integration QA.
import {createHash} from 'node:crypto';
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
 for(const item of [data,data.evolution,data.eggMoves,data.learnsets]){assert.match(item.url,/^\/data\/pokemon-(catalog|evolution|egg-moves|learnset)-[a-z0-9-]+\.json$/);assert.equal(createHash('sha256').update(await readFile(join(stage,item.url))).digest('hex'),item.sha256);}
 const learnIndex=JSON.parse(await readFile(join(stage,data.learnsets.url),'utf8'));assert.equal(Object.keys(learnIndex.files).length,1351);for(const [id,url] of Object.entries(learnIndex.files)){assert.match(url,new RegExp('^/data/pokemon-learnset-'+id+'-[a-f0-9]{64}\\.json,JSON.stringify({schema:1,source:data.source,pin:data.pin,catalog:{url:data.url,sha256:data.sha256,records:data.records,defaultSpecies:data.defaultSpecies,alternateVarieties:data.alternateVarieties,sourceManifest:data.sourceManifest,quality:data.quality},evolution:data.evolution,eggMoves:data.eggMoves,learnsets:data.learnsets,notice:'/notices/pokeapi-license.txt',scope:'Normalized game-rule reference fields only; no official art, audio or flavor text; no claim of trademark license.'},null,2)+'\n');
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
 await writeFile(join(stage,'_headers'),headers);
 const {xml}=draftMetadata(decision.plan);
 await writeFile(join(stage,'sitemap.xml'),xml);
 // Keep non-indexable HTML crawlable so crawlers can observe its noindex directive.
 await writeFile(join(stage,'robots.txt'),'User-agent: *\nDisallow:\n'+(decision.plan.indexable.length?'Sitemap: '+decision.origin+'/sitemap.xml\n':''));
 const info=JSON.parse(await readFile(join(stage,'build-info.json'),'utf8'));
 await writeFile(join(stage,'build-info.json'),JSON.stringify({...info,profile:'public',origin:decision.origin,indexing:decision.plan.indexable.length>0,ads:false,catalogSha256:data.sha256,evolutionSha256:data.evolution.sha256,eggMoveSha256:data.eggMoves.sha256,learnsetSha256:data.learnsets.sha256},null,2)+'\n');

 return data;
}
));assert.equal(createHash('sha256').update(await readFile(join(stage,url))).digest('hex'),url.split('-').at(-1).slice(0,-5));}
 await writeFile(join(stage,'data','provenance.json'),JSON.stringify({schema:1,source:data.source,pin:data.pin,catalog:{url:data.url,sha256:data.sha256,records:data.records,defaultSpecies:data.defaultSpecies,alternateVarieties:data.alternateVarieties,sourceManifest:data.sourceManifest,quality:data.quality},evolution:data.evolution,eggMoves:data.eggMoves,notice:'/notices/pokeapi-license.txt',scope:'Normalized game-rule reference fields only; no official art, audio or flavor text; no claim of trademark license.'},null,2)+'\n');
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
 await writeFile(join(stage,'_headers'),headers);
 const {xml}=draftMetadata(decision.plan);
 await writeFile(join(stage,'sitemap.xml'),xml);
 // Keep non-indexable HTML crawlable so crawlers can observe its noindex directive.
 await writeFile(join(stage,'robots.txt'),'User-agent: *\nDisallow:\n'+(decision.plan.indexable.length?'Sitemap: '+decision.origin+'/sitemap.xml\n':''));
 const info=JSON.parse(await readFile(join(stage,'build-info.json'),'utf8'));
 await writeFile(join(stage,'build-info.json'),JSON.stringify({...info,profile:'public',origin:decision.origin,indexing:decision.plan.indexable.length>0,ads:false,catalogSha256:data.sha256,evolutionSha256:data.evolution.sha256,eggMoveSha256:data.eggMoves.sha256},null,2)+'\n');

 return data;
}
