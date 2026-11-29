import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {csv} from '../src/data/catalog-source.mjs';
const manifest=JSON.parse(await readFile('docs/route-release-manifest.json','utf8'));
const ledger=JSON.parse(await readFile('docs/keyword-ledger-v15.json','utf8'));
const rights=csv(await readFile('docs/ASSET_RIGHTS_REGISTER.csv','utf8'));
const required=['asset_id','kind','source_url','upstream_version','sha256','rights_holder','license_or_basis','notice','allowed_public','allowed_commercial','allowed_transform','territories','expires_at','evidence_ref','reviewer','status','affected_routes'];
assert.ok(rights.length>=9);
for(const r of rights){for(const k of required)assert.ok(Object.hasOwn(r,k),'Missing register field '+k);assert.ok(['pending','blocked','approved','expired'].includes(r.status));assert.ok(['true','false'].includes(r.allowed_public)&&['true','false'].includes(r.allowed_commercial));if(r.status!=='approved')assert.ok(r.allowed_public==='false'&&r.allowed_commercial==='false','Unapproved rights must default to false');}
const assets=new Map(rights.map(r=>[r.asset_id,r]));assert.equal(assets.size,rights.length);
assert.equal(manifest.schema,1);assert.equal(manifest.routes.length,13);assert.equal(new Set(manifest.routes.map(r=>r.id)).size,13);
assert.deepEqual(manifest.routes.map(r=>r.url).sort(),[...new Set(ledger.rows.map(r=>r.url))].sort());
for(const r of manifest.routes){assert.ok(ledger.rows.some(row=>row.id===r.id&&row.url===r.url));for(const id of [...r.assets,...r.optionalBlockedAssets])assert.ok(assets.has(id),'Unknown asset '+id);assert.equal(r.publicApproval,false);assert.equal(r.commercialApproval,false);assert.equal(r.indexing,false);assert.equal(r.approvalEvidence,null);}
assert.equal(manifest.productionOrigin,null);assert.equal(manifest.approval,'pending');
for(const path of ['terms','contact','credits','privacy','about']){const html=await readFile('dist/'+path+'/index.html','utf8');assert.match(html,/noindex,nofollow/);}
for(const r of manifest.routes){const html=await readFile('dist'+r.url+'index.html','utf8');for(const p of ['/terms/','/contact/','/credits/','/privacy/'])assert.ok(html.includes('href="'+p+'"'),r.id+' missing policy link '+p);}
const report={schema:1,routeCount:manifest.routes.length,rightsGroups:rights.length,publicApproved:0,commercialApproved:0,indexable:0,previewOnly:true,scope:'Manifest and policy-page checks; not commercial clearance, legal advice or deployed-site evidence.'};
await mkdir('qa-output',{recursive:true});await writeFile('qa-output/final-release-acceptance.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
