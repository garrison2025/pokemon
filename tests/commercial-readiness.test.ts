import test from 'node:test';
import assert from 'node:assert/strict';
import {readiness} from '../scripts/commercial-readiness.mjs';
test('domain deferral does not approve rights, site review or network ads',()=>{
 const manifest={productionOrigin:null,routes:[{id:'G01',assets:['species'],commercialApproval:false}]};
 const rights=[{asset_id:'species',status:'pending',allowed_public:'false',allowed_commercial:'false'}];
 const report=readiness({manifest,rights,day:'2026-11-30'});
 assert.equal(report.domainDeferred,true);assert.deepEqual(report.corePending,['species']);assert.deepEqual(report.mediaPending,['sprites','cries']);assert.equal(report.networkAdsEnabled,false);assert.equal(report.commercialLaunchReady,false);
});
test('recorded rights never substitute for site review or a live advertiser',()=>{
 const manifest={productionOrigin:null,routes:[{id:'G01',assets:['species'],commercialApproval:true,approvalEvidence:'operator review'}]};
 const rights=['species','sprites','cries'].map(asset_id=>({asset_id,status:'approved',allowed_public:'true',allowed_commercial:'true',allowed_transform:'true',license_or_basis:'fixture license',reviewer:'fixture reviewer',evidence_ref:'fixture source',territories:'fixture territory'}));
 const r=readiness({manifest,rights,day:'2026-11-30',env:{ADSENSE_PUBLISHER_ID:'pub-1234567890123456'}});
 assert.equal(r.readyWithoutHostedMedia,true);assert.equal(r.hostedMediaRightsReady,true);assert.equal(r.external.siteReview,'unverified');assert.equal(r.commercialLaunchReady,false);
});
