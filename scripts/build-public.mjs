// Explicit non-advertising public build. Ordinary npm run build remains unchanged.
import {execFileSync} from 'node:child_process';
import {cp,readFile,writeFile,rm,rename} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {readPublicReleaseCheck} from './public-release-check.mjs';
import {draftMetadata} from './launch-plan.mjs';
import {publicToolHtml,publicHeaders,publicSupportHtml} from './public-assembly.mjs';
const output='dist-public',stage='.public-build-stage',review='.private-static-review';
await rm(output,{recursive:true,force:true});await rm(stage,{recursive:true,force:true});
const decision=await readPublicReleaseCheck();
if(!decision.ready)throw Error('Public build not approved:\n'+decision.blockers.join('\n'));
const env={...process.env,RELEASE_PROFILE:'private-preview',ENABLE_ADS:'false',ENABLE_ANALYTICS:'false',ENABLE_SPRITES:'false',ENABLE_CRIES:'false'};
const run=(script)=>execFileSync(process.platform==='win32'?'npm.cmd':'npm',['run',script],{env,stdio:'inherit'});
try{
 run('build');run('data:static-review');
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
 await rename(stage,output);
 console.log('Approved public candidate written to '+output+'; '+decision.plan.indexable.length+' indexable tools; ads disabled. No deployment performed.');
}finally{await rm(stage,{recursive:true,force:true});await rm(review,{recursive:true,force:true});}
