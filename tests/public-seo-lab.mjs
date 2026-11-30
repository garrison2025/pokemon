// TEST ONLY: exercise the same public assembly under a reserved HTTPS origin.
// The Chrome resolver maps the reserved hostname to a loopback TLS proxy.
// No actual domain, rights approval, external page navigation or publishing.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createServer} from 'node:https';
import {request} from 'node:http';
import {chromium} from 'playwright';
import {csv} from '../src/data/catalog-source.mjs';
import {publicReleaseCheck} from '../scripts/public-release-check.mjs';
import {assemblePublicCandidate} from '../scripts/assemble-public-candidate.mjs';
import {serveStaticReview} from '../scripts/serve-static-catalog-review.mjs';
const root=process.env.ATLAS_AUDIT_ROOT;assert.ok(root);
const req=createRequire(join(root,'package.json'));
const {default:lighthouse}=await import(pathToFileURL(req.resolve('lighthouse')).href);
const {launch}=await import(pathToFileURL(req.resolve('chrome-launcher')).href);
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const manifest=await read('docs/route-release-manifest.json'),ledger=await read('docs/keyword-ledger-v15.json');
const required=new Set(manifest.routes.flatMap(r=>r.assets));
const rights=csv(await readFile('docs/ASSET_RIGHTS_REGISTER.csv','utf8')).map(r=>required.has(r.asset_id)?{...r,status:'approved',allowed_public:'true',reviewer:'TEST ONLY',territories:'TEST ONLY',evidence_ref:'TEST ONLY',expires_at:''}:r);
const origin='https://example.test';
Object.assign(manifest,{productionOrigin:origin,approval:'approved',rightsContactEmail:'contact@example.test',rightsContactEvidence:'TEST ONLY',releaseEvidence:'TEST ONLY'});
for(const r of manifest.routes)Object.assign(r,{publicApproval:true,commercialApproval:false,approvalEvidence:'TEST ONLY',indexing:true});
const decision=publicReleaseCheck({manifest,ledger,rights,day:'2026-11-30',env:{}});
assert.ok(decision.ready,decision.blockers.join('; '));assert.equal(decision.plan.indexable.length,13);
const tmp=await mkdtemp(join(tmpdir(),'atlas-public-seo-')),stage=join(tmp,'site');
const report={schema:1,scope:'Reserved synthetic HTTPS production candidate, no actual domain or release approval; no ads; raw Lighthouse SEO scores',origin,rows:[]};let local,tls,chrome;
try{
 await assemblePublicCandidate({decision,review:resolve('.private-static-review'),stage});
 local=await serveStaticReview(0,stage);
 await promisify(execFile)('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=example.test','-addext','subjectAltName=DNS:example.test','-keyout',join(tmp,'key.pem'),'-out',join(tmp,'cert.pem')]);
 tls=createServer({key:await readFile(join(tmp,'key.pem')),cert:await readFile(join(tmp,'cert.pem'))},(incoming,out)=>{
  if(incoming.headers.host!=='example.test'||!['GET','HEAD'].includes(incoming.method)||!incoming.url.startsWith('/')||incoming.url.startsWith('//')){out.writeHead(403);out.end();return;}
  const target=request(local.origin+incoming.url,{method:incoming.method,headers:{'accept-encoding':'identity'}},res=>{out.writeHead(res.statusCode,res.headers);res.pipe(out);});target.on('error',()=>{out.writeHead(502);out.end();});target.end();
 });
 await new Promise((ok,reject)=>{tls.once('error',reject);tls.listen(0,'127.0.0.1',ok);});
 chrome=await launch({chromePath:chromium.executablePath(),chromeFlags:['--headless','--no-sandbox','--disable-dev-shm-usage','--ignore-certificate-errors','--no-proxy-server','--host-resolver-rules=MAP example.test 127.0.0.1:'+tls.address().port+', MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});
 for(const route of decision.plan.routes){
  const result=await lighthouse(route.canonical,{port:chrome.port,output:'json',logLevel:'error',onlyCategories:['seo'],maxWaitForLoad:30000});
  const l=result.lhr;assert.ok(!l.runtimeError,JSON.stringify(l.runtimeError));assert.equal(l.finalDisplayedUrl,route.canonical);
  const scores=l.categories.seo.auditRefs.map(({id,weight})=>({id,weight,score:l.audits[id].score,displayValue:l.audits[id].displayValue}));
  const row={path:route.url,seo:Math.round(l.categories.seo.score*100),audits:scores};report.rows.push(row);
  console.log('Public candidate SEO '+route.url+' '+JSON.stringify({seo:row.seo,failed:scores.filter(x=>x.weight>0&&x.score!==1)}));
  assert.equal(l.audits['is-crawlable'].score,1);assert.equal(l.audits.canonical.score,1);
 }
 assert.equal(report.rows.length,13);assert.ok(report.rows.every(r=>r.seo>=95),'Unmodified Lighthouse SEO score below 95');
}finally{await chrome?.kill();tls?.close();local?.server.close();await rm(tmp,{recursive:true,force:true});await mkdir('qa-output',{recursive:true});await writeFile('qa-output/public-seo-lab.json',JSON.stringify(report,null,2)+'\n');}
