import {readFile,readdir,writeFile,mkdir,stat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
export const paths=["/","/favorite-pokemon-picker/","/pokemon-name-generator/","/pokemon-wheel/","/guess-the-pokemon/","/pokemon-type-calculator/","/random-pokemon-type-generator/","/pokemon-breeding-calculator/","/pokemon-nature-chart/","/pokemon-iv-calculator/","/compare-pokemon/","/pokemon-go-evolution-calculator/","/daily-pokemon-guess/"];
const root=resolve('dist');
const report={schema:1,kind:'static build budget; not real user metrics',routes:[],assets:[],limits:{routeHtmlGzip:40960,allJsCssGzip:256000},brokenLinks:[]};
const headers=await readFile(join(root,'_headers'),'utf8');
if(!headers.includes('X-Robots-Tag: noindex, nofollow')||!headers.includes("script-src 'self'")||!headers.includes("frame-ancestors 'none'"))throw Error('Missing preview protection headers');
const robots=await readFile(join(root,'robots.txt'),'utf8');if(/Sitemap:/i.test(robots))throw Error('Preview must not advertise an indexable sitemap');
async function exists(p){try{return (await stat(p)).isFile()}catch{return false}}
for(const route of paths){const filename=join(root,route,'index.html'),bytes=await readFile(filename),html=bytes.toString();const gzip=gzipSync(bytes).length;report.routes.push({route,htmlBytes:bytes.length,htmlGzipBytes:gzip});if(gzip>report.limits.routeHtmlGzip)throw Error('HTML budget exceeded '+route);for(const m of html.matchAll(/\bhref="(\/(?!\/)[^"#?]*)"/g)){const url=new URL(m[1],'https://preview.invalid');const local=join(root,decodeURIComponent(url.pathname));if(!await exists(local)&&!await exists(join(local,'index.html')))report.brokenLinks.push({route,href:m[1]});}}
async function scan(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const p=join(dir,entry.name);if(entry.isDirectory())await scan(p);else if(/\.(js|css)$/.test(p)){const b=await readFile(p);report.assets.push({file:p.slice(root.length+1),bytes:b.length,gzipBytes:gzipSync(b).length});}}}
await scan(root);report.totalAssetGzip=report.assets.reduce((n,a)=>n+a.gzipBytes,0);if(report.totalAssetGzip>report.limits.allJsCssGzip)throw Error('Total JS/CSS gzip budget exceeded');if(report.brokenLinks.length)throw Error('Broken internal links: '+JSON.stringify(report.brokenLinks));await mkdir('qa-output',{recursive:true});await writeFile('qa-output/static-budget.json',JSON.stringify(report,null,2));console.log('Static preflight: '+paths.length+' routes; '+report.totalAssetGzip+' bytes all JS/CSS gzip; no broken internal links.');
