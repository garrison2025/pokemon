// Explicit non-advertising public build. Ordinary npm run build remains unchanged.
import {execFileSync} from 'node:child_process';
import {rm,rename} from 'node:fs/promises';
import {readPublicReleaseCheck} from './public-release-check.mjs';
import {adsenseVerificationConfig,addAdSenseVerification} from './adsense-verification.mjs';
import {staticSponsorConfig,addStaticSponsor} from './static-sponsorship.mjs';
import {assemblePublicCandidate} from './assemble-public-candidate.mjs';
import {configuredApprovedMedia} from './approved-media.mjs';
const output='dist-public',stage='.public-build-stage',review='.private-static-review';
await rm(output,{recursive:true,force:true});await rm(stage,{recursive:true,force:true});
const decision=await readPublicReleaseCheck();
if(!decision.ready)throw Error('Public build not approved:\n'+decision.blockers.join('\n'));
const adsense=adsenseVerificationConfig(process.env);
const sponsor=staticSponsorConfig(process.env.STATIC_SPONSORSHIP_JSON,decision);
const env={...process.env,RELEASE_PROFILE:'private-preview',ENABLE_ADS:'false',ENABLE_ANALYTICS:'false',ENABLE_SPRITES:'false',ENABLE_CRIES:'false'};
const run=(script)=>execFileSync(process.platform==='win32'?'npm.cmd':'npm',['run',script],{env,stdio:'inherit'});
try{
 run('build');run('data:static-review');
 const data=await assemblePublicCandidate({decision,review,stage});
 await configuredApprovedMedia(stage,decision);
 await addAdSenseVerification(stage,adsense);
 await addStaticSponsor(stage,sponsor,decision);
 await rename(stage,output);
 console.log('Approved public candidate written to '+output+'; '+decision.plan.indexable.length+' indexable tools; ads disabled; AdSense verification metadata '+(adsense?'included':'not configured')+'. No deployment performed.');
}finally{await rm(stage,{recursive:true,force:true});await rm(review,{recursive:true,force:true});}
