// Audit the exact committed npm lock, not a newly resolved dependency tree.
// A registry failure is not a clean audit. Never run npm audit fix --force automatically.
import {spawnSync} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
export function summarizeAudit(report){
 const levels=['info','low','moderate','high','critical'];
 if(report?.error||report?.auditReportVersion!==2||!report?.vulnerabilities||Array.isArray(report.vulnerabilities))throw Error('npm audit report unavailable or invalid');
 const counts=report.metadata?.vulnerabilities;
 if(!counts||levels.some(k=>!Number.isSafeInteger(counts[k])||counts[k]<0)||counts.total!==levels.reduce((n,k)=>n+counts[k],0))throw Error('Invalid vulnerability counts');
 return {counts,pass:counts.high===0&&counts.critical===0,findings:Object.entries(report.vulnerabilities).map(([name,v])=>({name,severity:v.severity,isDirect:v.isDirect,range:v.range,fixAvailable:v.fixAvailable,via:v.via}))};
}
export async function runAudit(){
 const dir='qa-output/dependency-audit';await mkdir(dir,{recursive:true});
 const lock=await readFile('package-lock.json');const summary={schema:1,lockSha256:createHash('sha256').update(lock).digest('hex'),checkedAt:new Date().toISOString(),threshold:'high',scopes:{}};let ok=true;
 for(const scope of ['all','production']){
  const args=['audit','--json','--audit-level=high',...(scope==='production'?['--omit=dev']:[])];
  const r=spawnSync(process.platform==='win32'?'npm.cmd':'npm',args,{encoding:'utf8',timeout:120000,maxBuffer:16*1024*1024,shell:process.platform==='win32'});
  await writeFile(dir+'/'+scope+'.json',r.stdout||'{}');await writeFile(dir+'/'+scope+'.stderr.txt',r.stderr||'');
  try{if(r.error||r.signal||![0,1].includes(r.status))throw Error('npm audit execution failed: '+(r.error?.message||r.signal||r.status));const s=summarizeAudit(JSON.parse(r.stdout));if((r.status===0)!==s.pass)throw Error('Audit exit status disagrees with report');summary.scopes[scope]=s;ok&&=s.pass;}
  catch(e){summary.scopes[scope]={pass:false,error:e.message};ok=false;}
 }
 summary.pass=ok;await writeFile(dir+'/summary.json',JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify({lockSha256:summary.lockSha256,scopes:Object.fromEntries(Object.entries(summary.scopes).map(([k,v])=>[k,{pass:v.pass,counts:v.counts,error:v.error}])),pass:ok}));if(!ok)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await runAudit();
