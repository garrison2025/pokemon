import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {csv} from '../src/data/catalog-source.mjs';
import {publicReleaseCheck} from './public-release-check.mjs';
const manifest=JSON.parse(await readFile('docs/route-release-manifest.json','utf8'));
const ledger=JSON.parse(await readFile('docs/keyword-ledger-v15.json','utf8'));
const rights=csv(await readFile('docs/ASSET_RIGHTS_REGISTER.csv','utf8'));
const required=['asset_id','kind','source_url','upstream_version','sha256','rights_holder','license_or_basis','notice','allowed_public','allowed_commercial','allowed_transform','territories','expires_at','evidence_ref','reviewer','status','affected_routes'];
assert.ok(rights.length>=9);
for(const r of rights){for(const k of required)assert.ok(Object.hasOwn(r,k),'Missing register field '+k);assert.ok(['pending','blocked','approved','expired'].includes(r.status));assert.ok(['true','false'].includes(r.allowed_public)&&['true','false'].includes(r.allowed_commercial));if(r.status!=='approved')assert.ok(r.allowed_public==='false'&&r.allowed_commercial==='false','Unapproved rights must default to false');}
const assets=new Map(rights.map(r=>[r.asset_id,r]));assert.equal(assets.size,rights.length);
assert.equal(manifest.schema,1);assert.equal(manifest.routes.length,13);assert.equal(new Set(manifest.routes.map(r=>r.id)).size,13);
assert.deepEqual(manifest.routes.map(r=>r.url).sort(),[...new Set(ledger.rows.map(r=>r.url))].sort());
for(const r of manifest.routes){assert.ok(ledger.rows.some(row=>row.id===r.id&&row.url===r.url));for(const id of [...r.assets,...r.optionalBlockedAssets])assert.ok(assets.has(id),'Unknown asset '+id);for(const k of ['publicApproval','commercialApproval','indexing'])assert.equal(typeof r[k],'boolean');assert.ok(!r.commercialApproval||r.publicApproval);assert.ok(!r.indexing||r.publicApproval);if(r.publicApproval)assert.ok(typeof r.approvalEvidence==='string'&&r.approvalEvidence.trim());}
assert.ok(['pending','approved'].includes(manifest.approval));
const decision=publicReleaseCheck({manifest,ledger,rights,day:new Date().toISOString().slice(0,10),env:{}});
if(manifest.approval==='approved')assert.ok(decision.ready,decision.blockers.join('; '));
for(const path of ['terms','contact','credits','privacy','about']){const html=await readFile('dist/'+path+'/index.html','utf8');assert.match(html,/noindex,nofollow/);}
for(const r of manifest.routes){const html=await readFile('dist'+r.url+'index.html','utf8');for(const p of ['/terms/','/contact/','/credits/','/privacy/'])assert.ok(html.includes('href="'+p+'"'),r.id+' missing policy link '+p);}
const report={schema:1,routeCount:manifest.routes.length,rightsGroups:rights.length,publicApproved:manifest.routes.filter(r=>r.publicApproval).length,commercialApproved:manifest.routes.filter(r=>r.commercialApproval).length,indexable:decision.plan?.indexable.length??0,previewOnly:true,scope:'Manifest and policy-page checks; not commercial clearance, legal advice or deployed-site evidence.'};
await mkdir('qa-output',{recursive:true});await writeFile('qa-output/final-release-acceptance.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
