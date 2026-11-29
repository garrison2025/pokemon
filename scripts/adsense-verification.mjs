import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export function adsenseVerificationConfig(env={}){
 const id=env.ADSENSE_PUBLISHER_ID;
 if(id===undefined||id==='')return null;
 if(typeof id!=='string'||id.length!==20||!/^pub-[0-9]{16}$/.test(id)||id==='pub-0000000000000000')throw Error('ADSENSE_PUBLISHER_ID must be the actual pub- ID from the operator AdSense account');
 return {id,meta:'<meta name="google-adsense-account" content="ca-'+id+'">',adsTxt:'google.com, '+id+', DIRECT, f08c47fec0942fa0\n'};
}
export async function addAdSenseVerification(stage,config){
 if(!config)return false;
 const path=join(stage,'index.html'),html=await readFile(path,'utf8');
 assert.ok(html.includes('</head>'));assert.doesNotMatch(html,/google-adsense-account|adsbygoogle|googlesyndication/i);
 await writeFile(path,html.replace('</head>',config.meta+'</head>'));
 await writeFile(join(stage,'ads.txt'),config.adsTxt,{flag:'wx'});
 return true;
}
