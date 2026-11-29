import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {csv} from '../src/data/catalog-source.mjs';
import {customOrigin,launchPlan} from './launch-plan.mjs';

export function publicReleaseCheck({manifest,ledger,rights,day,env={}}){
 const blockers=[];
 let origin,plan;
 try{origin=customOrigin(manifest.productionOrigin);plan=launchPlan({origin,manifest,ledger,rights,day});}catch(e){blockers.push('Confirmed production origin and valid release manifests required: '+e.message);}
 if(env.RELEASE_PROFILE&&env.RELEASE_PROFILE!=='public')blockers.push('This command prepares only the non-advertising public profile.');
 for(const flag of ['ENABLE_ADS','ENABLE_ANALYTICS','ENABLE_SPRITES','ENABLE_CRIES'])if(env[flag]&&env[flag]!=='false')blockers.push(flag+' must remain false.');
 const email=manifest.rightsContactEmail;
 if(typeof email!=='string'||!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)||!manifest.rightsContactEvidence)blockers.push('Verified rights-notice email and its confirmation record required.');
 if(!manifest.releaseEvidence)blockers.push('Documented public release decision required.');
 if(!plan){const pending=rights.filter(r=>manifest.routes.some(t=>t.assets.includes(r.asset_id))&&(r.status!=='approved'||r.allowed_public!=='true'));if(pending.length)blockers.push('Required data/mark decisions pending: '+pending.map(r=>r.asset_id).join(', '));}
 if(plan&&!plan.allPublicReady)blockers.push(...plan.routes.filter(r=>!r.publicReady).map(r=>r.id+': '+r.blockers.join('; ')));
 return {ready:blockers.length===0,origin:origin??null,contactEmail:typeof email==='string'?email:null,blockers,plan:plan??null};
}
export async function readPublicReleaseCheck(env=process.env){
 const manifest=JSON.parse(await readFile('docs/route-release-manifest.json','utf8'));
 const ledger=JSON.parse(await readFile('docs/keyword-ledger-v15.json','utf8'));
 const rights=csv(await readFile('docs/ASSET_RIGHTS_REGISTER.csv','utf8'));
 const result=publicReleaseCheck({manifest,ledger,rights,day:new Date().toISOString().slice(0,10),env});
 // Synthetic fixtures may use reserved domains in pure tests, never in actual release inputs.
 if(result.origin&&(/\.(test|invalid|example)$/.test(new URL(result.origin).hostname)||/^(.*\.)?example\.(com|net|org)$/.test(new URL(result.origin).hostname)))result.blockers.push('Reserved test domain cannot be published.');
 const placeholder=v=>typeof v==='string'&&/^(test only|pending|unknown|none|not approved)$/i.test(v.trim());
 if([manifest.releaseEvidence,manifest.rightsContactEvidence,...manifest.routes.map(r=>r.approvalEvidence),...rights.filter(r=>r.allowed_public==='true').flatMap(r=>[r.reviewer,r.evidence_ref,r.license_or_basis,r.territories])].some(placeholder))result.blockers.push('Placeholder approval evidence cannot be used for release.');
 result.ready=result.blockers.length===0;
 return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=await readPublicReleaseCheck();
 console.log(JSON.stringify({ready:result.ready,origin:result.origin,blockers:result.blockers,indexable:result.plan?.indexable??[],ads:false},null,2));
 if(!result.ready)process.exitCode=1;
}
