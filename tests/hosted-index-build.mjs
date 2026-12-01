import assert from 'node:assert/strict';
import {mkdtemp,cp,readFile,writeFile,access,rm,mkdir} from 'node:fs/promises';
import {join} from 'node:path';import {tmpdir} from 'node:os';
import {cloudflareIndexBuild,indexPolicy} from '../src/config/index-policy.mjs';
import {assembleHostedIndex,indexPaths,toolPaths} from '../scripts/assemble-hosted-index.mjs';
import {assertHostedIndexPage,assertHostedIndexInfo,assertHostedSitemap} from '../scripts/hosted-index-policy.mjs';
assert.equal(cloudflareIndexBuild({}),false);
assert.equal(cloudflareIndexBuild({CF_PAGES:'1',CF_PAGES_BRANCH:'main'}),true);
for(const b of ['feature/test','main-test','preview',''])assert.equal(cloudflareIndexBuild({CF_PAGES:'1',CF_PAGES_BRANCH:b}),false);
assert.equal(cloudflareIndexBuild({CF_PAGES_BRANCH:'main'}),false);
const dir=await mkdtemp(join(tmpdir(),'atlas-index-build-')),stage=join(dir,'site');
const read=p=>readFile(join(stage,p),'utf8');
const before=await readFile('dist/build-info.json','utf8');
try{
 await cp('dist',stage,{recursive:true});const info=await assembleHostedIndex(stage);assertHostedIndexInfo(info);
 assert.equal(info.indexing,true);assert.equal(info.ads,false);
 const headers=await read('_headers');const rules=headers.split(/\r?\n\r?\n/);
 const global=rules.find(x=>x.startsWith('/*\n'));assert.ok(global);assert.doesNotMatch(global,/X-Robots-Tag/);assert.match(global,/Content-Security-Policy/);
 assert.equal(rules.filter(x=>x.startsWith('/build-info.json\n')).length,1);assert.match(rules.find(x=>x.startsWith('/build-info.json\n')), /Cache-Control: no-store/);
 for(const rule of ['https://:project.pages.dev/*','https://:version.:project.pages.dev/*','https://www.critterslate.com/*','/build-info.json','/404.html','/notices/*']){
  const block=rules.find(x=>x.startsWith(rule+'\n'));assert.ok(block,'Missing noindex rule '+rule);assert.match(block,/X-Robots-Tag: noindex, nofollow/);
 }
 for(const path of indexPaths){
  const html=await read(join(path,'index.html'));assertHostedIndexPage(info,indexPolicy.origin,path,'',html);assertHostedIndexPage(info,'https://pokemon-5nj.pages.dev',path,'noindex',html);
  if(toolPaths.includes(path)){const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];assert.equal(graph.find(x=>x['@type']==='WebPage').url,indexPolicy.origin+path);assert.equal(graph.find(x=>x['@type']==='WebApplication').url,indexPolicy.origin+path);}
 }
 assertHostedSitemap(await read('sitemap.xml'),indexPaths);assert.equal(await read('robots.txt'),'User-agent: *\nAllow: /\n\nSitemap: https://critterslate.com/sitemap.xml\n');
 assert.match(await read('404.html'),/noindex/);
 await assert.rejects(access(join(stage,'data')));await assert.rejects(access(join(stage,'ads.txt')));
 assert.equal(await readFile('dist/build-info.json','utf8'),before);await assert.rejects(access('dist/sitemap.xml'));
 await mkdir('qa-output',{recursive:true});await writeFile('qa-output/hosted-index-build.json',JSON.stringify({scope:'Isolated static assembly, not actual index or deployment',indexOrigin:indexPolicy.origin,paths:indexPaths,tools:13,legacyHeaderNoindex:true,previewBuildUnchanged:true,ads:false,pass:true},null,2)+'\n');
 console.log('Index assembly passed: 18 HTML pages, exact sitemap, origin-scoped headers and unchanged preview.');
}finally{await rm(dir,{recursive:true,force:true});}
