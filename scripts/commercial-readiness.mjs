// Domain-independent status report; never grants rights or enables ads.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {csv} from '../src/data/catalog-source.mjs';
import {adsenseVerificationConfig} from './adsense-verification.mjs';
const approved=(r,scope,day)=>!!r&&r.status==='approved'&&r['allowed_'+scope]==='true'&&(!r.expires_at||/^\d{4}-\d{2}-\d{2}$/.test(r.expires_at)&&r.expires_at>=day)&&['evidence_ref','license_or_basis','reviewer','territories'].every(k=>typeof r[k]==='string'&&r[k].trim()&&!/^(pending|unknown|none|not approved|test only)$/i.test(r[k].trim()));
export function readiness({rights,manifest,env={},day}){
 const assets=new Map(rights.map(r=>[r.asset_id,r]));
 const required=[...new Set(manifest.routes.flatMap(r=>r.assets))];
 const corePending=required.filter(a=>!approved(assets.get(a),'public',day)||!approved(assets.get(a),'commercial',day));
 const mediaPending=['sprites','cries'].filter(a=>!approved(assets.get(a),'public',day)||!approved(assets.get(a),'commercial',day)||(a==='sprites'&&assets.get(a)?.allowed_transform!=='true'));
 let verificationConfigured=false;try{verificationConfigured=!!adsenseVerificationConfig(env);}catch{}
 return {schema:1,day,domainDeferred:!manifest.productionOrigin,corePending,mediaPending,
 readyWithoutHostedMedia:corePending.length===0,hostedMediaRightsReady:mediaPending.length===0,
 routes:manifest.routes.map(r=>({id:r.id,commercialEvidence:r.commercialApproval===true&&!!r.approvalEvidence,missingAssets:r.assets.filter(a=>!approved(assets.get(a),'commercial',day))})),
 engineering:{originalStatProfiles:true,optionalReviewedMediaPipeline:true,adsenseOwnershipVerification:true,staticSponsorNoScript:true,adsensePublisherConfigured:verificationConfigured,adServingImplemented:false},
 external:{siteReview:'unverified',ageTreatment:'requires audience assessment and actual account configuration',consent:'requires applicable consent review and certified CMP where required',rightsNoticeContact:!!manifest.rightsContactEmail&&!!manifest.rightsContactEvidence},
 networkAdsEnabled:false,commercialLaunchReady:false,note:'This report is not permission or an AdSense approval. No ads or indexing are changed.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const manifest=JSON.parse(await readFile('docs/route-release-manifest.json','utf8'));
 const rights=csv(await readFile('docs/ASSET_RIGHTS_REGISTER.csv','utf8'));
 const report=readiness({rights,manifest,env:process.env,day:new Date().toISOString().slice(0,10)});
 await mkdir('qa-output',{recursive:true});await writeFile('qa-output/commercial-readiness.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}
