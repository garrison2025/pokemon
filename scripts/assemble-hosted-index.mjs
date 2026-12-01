// Static Cloudflare Pages production metadata only; no assets, ads, client data, or rights changes.
import assert from 'node:assert/strict';
import {readFile,writeFile,access} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gzipSync} from 'node:zlib';
import {indexPolicy,supportPaths,cloudflareIndexBuild} from '../src/config/index-policy.mjs';
import {siteBrand} from '../src/config/site-brand.mjs';
import {publicSeoGraph} from './public-assembly.mjs';
import {assertHostedIndexInfo,assertHostedIndexPage,assertHostedSitemap} from './hosted-index-policy.mjs';
const manifest=JSON.parse(await readFile(new URL('../docs/route-release-manifest.json',import.meta.url),'utf8'));
export const toolPaths=manifest.routes.map(r=>r.url);
export const indexPaths=[...toolPaths,...supportPaths];
const descriptions={
 '/about/':'About Critter Slate, its independent browser tools, calculation methods, data sources and corrections.',
 '/contact/':'Contact Critter Slate for reproducible tool errors, corrections and copyright concerns.',
 '/credits/':'Data sources, pinned game-data references, original graphics and copyright notices for Critter Slate.',
 '/privacy/':'How Critter Slate uses browser storage, optional third-party data requests and local media.',
 '/terms/':'Terms of use and limitations for Critter Slate independent reference tools.'
};
export function indexHtml(html,path){
 const canonical=new URL(path,indexPolicy.origin).href;
 const robots=/<meta name="robots" content="noindex,nofollow"\s*\/?\s*>/g;
 assert.equal([...html.matchAll(robots)].length,1,'Expected exactly one preview robots tag: '+path);
 assert.doesNotMatch(html,/<link[^>]+rel=["']canonical["']/i);
 let out=html.replace(robots,'<meta name="robots" content="index,follow">');
 const tags='<link rel="canonical" href="'+canonical+'"><meta property="og:url" content="'+canonical+'">';
 if(toolPaths.includes(path)){
  out=publicSeoGraph(out,{canonical});
  out=out.replace('<strong>Preview</strong>','<strong>Independent reference tool</strong>')
    .replaceAll('Real game records load automatically on the hosted preview; you can also choose demo mode.','Real game records load automatically on the main and legacy domains; you can also choose demo mode.')
    .replaceAll('This is a review build, not a commercial release.','This independent reference site runs no ads; no official endorsement or commercial rights are claimed.');
 }else{
  if(!/<meta name="description"/.test(out))out=out.replace('</head>','<meta name="description" content="'+descriptions[path]+'"></head>');
  out=out.replaceAll('independent development preview','independent reference website').replaceAll('independent preview','independent reference website').replaceAll('This preview has no analytics','This website has no analytics').replaceAll('Use of this preview','Use of this website').replaceAll('The preview can change or be withdrawn.','The website can change or be withdrawn.').replaceAll('No official media pack is supplied or hosted by the preview.','No official media pack is supplied or hosted.').replaceAll('No endorsement or production release is claimed.','No endorsement or third-party commercial rights are claimed.');
 }
 out=out.replace('</head>',tags+'</head>');
 assert.doesNotMatch(out,/googlesyndication|adsterra|google-analytics\.com|raw\.githubusercontent\.com\/PokeAPI\/sprites/i);
 assert.ok(gzipSync(out).length<=40960,'Indexed HTML exceeds existing budget: '+path);
 return out;
}
export function indexHeaders(headers){
 const line=/^  X-Robots-Tag: noindex, nofollow\r?\n/gm;
 assert.equal([...headers.matchAll(line)].length,1);
 // Absolute host patterns are a documented Cloudflare Pages static _headers feature.
 const legacy='https://:project.pages.dev/*\n  X-Robots-Tag: noindex, nofollow\n\nhttps://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex, nofollow\n';
 const cleaned=headers.replace(line,'').replace('/build-info.json\n  Cache-Control: no-store','/build-info.json\n  Cache-Control: no-store\n  X-Robots-Tag: noindex, nofollow');
 return cleaned+'\n'+legacy+'\n/notices/*\n  X-Robots-Tag: noindex, nofollow\n\n/404.html\n  X-Robots-Tag: noindex, nofollow\n\nhttps://www.critterslate.com/*\n  X-Robots-Tag: noindex, nofollow\n';
}
export async function assembleHostedIndex(root){
 assert.equal(indexPolicy.origin,siteBrand.confirmedOrigin);assert.equal(toolPaths.length,13);assert.equal(new Set(indexPaths).size,18);
 assert.equal(manifest.productionOrigin,indexPolicy.origin);
 // This assembly must not change the separately reviewed commercial / redistribution gates.
 assert.equal(manifest.approval,'pending');assert.ok(manifest.routes.every(r=>!r.commercialApproval&&!r.publicApproval&&!r.indexing));
 const info=JSON.parse(await readFile(join(root,'build-info.json'),'utf8'));assertHostedIndexInfo(info);assert.equal(info.indexing,false);assert.match(info.commit||'',/^[a-f0-9]{40}$/);
 await assert.rejects(access(join(root,'data')));await assert.rejects(access(join(root,'ads.txt')));
 const next={...info,profile:'indexed-reference',indexing:true,indexOrigin:indexPolicy.origin};
 for(const path of indexPaths){
  const file=join(root,path,'index.html'),html=indexHtml(await readFile(file,'utf8'),path);
  assertHostedIndexPage(next,indexPolicy.origin,path,'',html);assertHostedIndexPage(next,siteBrand.previewOrigin,path,'noindex, nofollow',html);
  await writeFile(file,html);
 }
 const headers=indexHeaders(await readFile(join(root,'_headers'),'utf8'));
 assert.ok(headers.includes("script-src 'self'")&&headers.includes("frame-ancestors 'none'"));await writeFile(join(root,'_headers'),headers);
 const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+indexPaths.map(p=>'  <url><loc>'+new URL(p,indexPolicy.origin).href+'</loc></url>').join('\n')+'\n</urlset>\n';
 assertHostedSitemap(xml,indexPaths);await writeFile(join(root,'sitemap.xml'),xml,{flag:'wx'});
 await writeFile(join(root,'robots.txt'),'User-agent: *\nAllow: /\n\nSitemap: '+indexPolicy.origin+'/sitemap.xml\n');
 await writeFile(join(root,'build-info.json'),JSON.stringify(next,null,2)+'\n');
 console.log('Indexed reference metadata assembled: '+toolPaths.length+' tools + '+supportPaths.length+' support pages; legacy/preview noindex via host headers; ads off.');
 return next;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 if(cloudflareIndexBuild(process.env))await assembleHostedIndex(resolve('dist'));
 else console.log('Non-production build: preserve preview noindex and no sitemap.');
}
