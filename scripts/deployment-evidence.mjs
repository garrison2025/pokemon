// Deployment evidence only: never changes indexing or commercial release permissions.
import {execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {siteBrand} from '../src/config/site-brand.mjs';
import {indexPolicy,supportPaths} from '../src/config/index-policy.mjs';
import {assertHostedIndexInfo,assertHostedIndexPage,assertHostedSitemap} from './hosted-index-policy.mjs';
const ledger=JSON.parse(await readFile(new URL('../docs/keyword-ledger-v15.json',import.meta.url),'utf8'));
const paths=[...new Set(ledger.rows.map(row=>row.url))];
assert.equal(paths.length,13,'Expected exactly 13 tool routes');
const shaPattern=/^[a-f0-9]{40}$/i;
const mode=process.argv[2];
if(mode==='stamp'){
  let commit=process.env.CF_PAGES_COMMIT_SHA||process.env.GITHUB_SHA;
  if(!commit){try{commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}catch{commit=null;}}
  if(commit!==null&&!shaPattern.test(commit))throw Error('Invalid build commit SHA');
  const info={schema:1,commit:commit?.toLowerCase()??null,profile:'private-preview',routeCount:paths.length,indexing:false,ads:false};
  await writeFile('dist/build-info.json',JSON.stringify(info,null,2)+'\n');
  console.log('Preview build evidence: '+(info.commit??'local source without Git metadata'));
}else if(mode==='verify'){
  const origin=new URL(process.argv[3]||'');
  const expected=process.argv[4]||'';
  if(origin.protocol!=='https:'||origin.username||origin.password||origin.port||origin.pathname!=='/'||origin.search||origin.hash)throw Error('Provide an HTTPS preview origin only');
  if(!shaPattern.test(expected))throw Error('Provide the full expected commit SHA');
  const nonce=Date.now();
  async function get(path){
    const u=new URL(path,origin);u.searchParams.set('_deployment_check',String(nonce));
    return fetch(u,{redirect:'manual',signal:AbortSignal.timeout(20000),headers:{'Cache-Control':'no-cache'}});
  }
  function protectedResponse(r){assert.match(r.headers.get('x-robots-tag')||'',/\bnoindex\b/i,'Missing HTTP noindex');}
  const rows=[];let info;
  const requireIndex=process.argv.includes('--expect-index');
  async function check(path,fn){
    try{const response=await get(path);await fn(response);rows.push({path,status:response.status,pass:true});}
    catch(e){rows.push({path,pass:false,error:String(e.message||e)});}
  }
  await check('/build-info.json',async r=>{
    assert.equal(r.status,200);protectedResponse(r);
    info=await r.json();assertHostedIndexInfo(info);assert.equal(info.commit,expected.toLowerCase(),'Deployed commit differs');if(requireIndex)assert.equal(info.indexing,true,'Main deployment still uses noindex build');
  });
  for(const path of paths)await check(path,async r=>{
    assert.equal(r.status,200);assert.ok(info,'Build info not verified');
    assert.ok(r.headers.get('content-security-policy'),'Missing CSP');
    const html=await r.text();assertHostedIndexPage(info,origin.origin,path,r.headers.get('x-robots-tag'),html);
    assert.equal([...html.matchAll(/<h1\b/gi)].length,1);
    assert.match(html,/\bid=["']tool-form["']/);
    const desc=html.match(/<meta name="description" content="([^"]+)"/)?.[1];assert.ok(desc,'Missing live meta description');
    const decoded=desc.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[0-9a-f]+);/gi,x=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>'}[x]??String.fromCodePoint(x.startsWith('&#x')?parseInt(x.slice(3,-1),16):parseInt(x.slice(2,-1),10))));
    assert.ok([...decoded].length<=160,'Live description exceeds budget: '+path);
    for(const tag of ['property="og:description"','name="twitter:description"'])assert.ok(html.includes('<meta '+tag+' content="'+desc+'"'),'Live social description mismatch: '+path);
    assert.doesNotMatch(html,/googlesyndication|adsterra|google-analytics\.com|raw\.githubusercontent\.com\/PokeAPI\/sprites/i);
  });
  if(info?.indexing){for(const path of supportPaths)await check(path,async r=>{assert.equal(r.status,200);assertHostedIndexPage(info,origin.origin,path,r.headers.get('x-robots-tag'),await r.text());});
   await check('/sitemap.xml',async r=>{assert.equal(r.status,200);assertHostedSitemap(await r.text(),[...paths,...supportPaths]);if(origin.origin!==indexPolicy.origin)protectedResponse(r);});}
  await check('/robots.txt',async r=>{assert.equal(r.status,200);const robots=await r.text();assert.match(robots,/User-agent:\s*\*/i);if(info?.indexing){assert.ok(robots.includes('Sitemap: '+indexPolicy.origin+'/sitemap.xml'));assert.doesNotMatch(robots,/^Disallow:\s*\/\s*$/m);}else assert.doesNotMatch(robots,/Sitemap:/i);});
  await check('/__deployment-check-missing-page__/',async r=>{assert.equal(r.status,404,'Expected real HTTP 404');});
  const report={origin:origin.origin,expectedCommit:expected.toLowerCase(),checkedAt:new Date().toISOString(),rows,pass:rows.every(r=>r.pass)};
  await mkdir('qa-output',{recursive:true});await writeFile(origin.origin===siteBrand.confirmedOrigin?'qa-output/deployment-verification-main.json':'qa-output/deployment-verification.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));if(!report.pass)process.exitCode=1;
}else throw Error('Usage: node scripts/deployment-evidence.mjs stamp | verify https://preview.example <full SHA>');
