import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {csv} from '../src/data/catalog-source.mjs';
import {customOrigin,launchPlan,draftMetadata} from '../scripts/launch-plan.mjs';
const ledger=JSON.parse(readFileSync(new URL('../docs/keyword-ledger-v15.json',import.meta.url),'utf8'));
const pending=JSON.parse(readFileSync(new URL('../docs/route-release-manifest.json',import.meta.url),'utf8'));
Object.assign(pending,{approval:'pending',productionOrigin:null});for(const r of pending.routes)Object.assign(r,{publicApproval:false,commercialApproval:false,indexing:false,approvalEvidence:null});
const rights=csv(readFileSync(new URL('../docs/ASSET_RIGHTS_REGISTER.csv',import.meta.url),'utf8'));
const origin='https://example.test',day='2026-11-29';
test('production origin rejects preview hosts, credentials and paths',()=>{
 assert.equal(customOrigin(origin+'/'),origin);
 for(const url of ['https://pages.dev','https://pokemon-5nj.pages.dev','http://example.test','https://user@example.test','https://example.test/path','https://127.0.0.1','https://example.test/?q=x'])assert.throws(()=>customOrigin(url));
});
test('synthetic pending approvals produce 13 draft canonicals but no indexable URLs',()=>{
 const p=launchPlan({origin,manifest:pending,ledger,rights,day});
 assert.equal(Object.keys(p.canonical).length,13);assert.equal(p.indexable.length,0);assert.equal(p.allPublicReady,false);assert.equal(p.deployable,false);
 assert.equal(p.routes.every((r:{publicReady:boolean})=>!r.publicReady),true);
 const m=draftMetadata(p);assert.doesNotMatch(m.xml,/<loc>/);assert.equal(m.robots,'User-agent: *\nDisallow: /\n');
});
test('synthetic approvals: include only explicitly indexable routes and never enable deployment or ads',()=>{
 const manifest=structuredClone(pending);
 manifest.productionOrigin=origin;manifest.approval='approved';
 for(const r of manifest.routes){r.publicApproval=true;r.approvalEvidence='TEST ONLY';r.indexing=r.id==='G03';}
 const reviewed=rights.map(r=>({...r,status:'approved',allowed_public:'true',reviewer:'TEST ONLY',territories:'TEST ONLY',evidence_ref:'TEST ONLY',expires_at:''}));
 const p=launchPlan({origin,manifest,ledger,rights:reviewed,day});
 assert.equal(p.allPublicReady,true);assert.deepEqual(p.indexable,[origin+'/pokemon-name-generator/']);assert.equal(p.deployable,false);assert.equal(p.adsEnabled,false);
 assert.match(draftMetadata(p).xml,/<loc>https:\/\/example.test\/pokemon-name-generator\/<\/loc>/);
 manifest.routes[0].publicApproval=false;
 assert.equal(launchPlan({origin,manifest,ledger,rights:reviewed,day}).indexable.length,0);
 manifest.routes[0].publicApproval=true;
 const expired=reviewed.map(r=>r.asset_id==='marks'?{...r,expires_at:'2026-11-28'}:r);
 assert.equal(launchPlan({origin,manifest,ledger,rights:expired,day}).indexable.length,0);
 assert.equal(launchPlan({origin:'https://other.test',manifest,ledger,rights:reviewed,day}).indexable.length,0);
});
