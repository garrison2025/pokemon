// Read-only upstream inspection by default. Never execute upstream code or copy third-party art.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const sha=/^[a-f0-9]{40}$/;
const pinFiles={catalog:'src/data/catalog-source.mjs',api:'src/lib/egg-move-source.ts',art:'src/lib/reference-artwork.ts'};
const pinNames={catalog:'pin',api:'apiPin',art:'artworkPin'};
const repos={catalog:'PokeAPI/pokeapi',api:'PokeAPI/api-data',art:'PokeAPI/sprites'};
const origin='https://pokemon-5nj.pages.dev';
const out='qa-output/maintenance.json';
const get=async(url,options={})=>{
 const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(60000),...options});
 assert.ok(res.ok,'HTTP '+res.status+' '+new URL(url).pathname);
 return res;
};
const api=async(path)=> (await get('https://api.github.com/'+path,{headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(process.env.GH_TOKEN?{Authorization:'Bearer '+process.env.GH_TOKEN}:{})}})).json();
const raw=async(repo,commit,path,max=20000000)=>{
 assert.match(commit,sha);
 const res=await get('https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+path);
 const length=Number(res.headers.get('content-length')||0);assert.ok(length<=max,'Source exceeds limit: '+path);
 const bytes=Buffer.from(await res.arrayBuffer());assert.ok(bytes.length<=max,'Source exceeds limit: '+path);return bytes;
};
const hash=b=>createHash('sha256').update(b).digest('hex');
const txt=path=>readFile(path,'utf8');
const tracked=()=>execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
const tree=async(repo,ref,path)=>{
 let next=ref;for(const part of path.split('/').filter(Boolean)){
  const data=await api('repos/'+repo+'/git/trees/'+next);assert.ok(!data.truncated,'Truncated upstream tree');
  const entry=data.tree.find(x=>x.path===part&&x.type==='tree');assert.ok(entry,'Missing tree '+path);next=entry.sha;
 }
 const data=await api('repos/'+repo+'/git/trees/'+next);assert.ok(!data.truncated,'Truncated upstream tree');
 return new Map(data.tree.map(x=>[x.path,{sha:x.sha,type:x.type}]));
};
export function changedEntries(a,b,keys){return keys.filter(k=>a.get(k)?.sha!==b.get(k)?.sha);}
export function sameCoverage(a,b,keys){return keys.every(k=>Boolean(a.has(k))===Boolean(b.has(k)));}
export function replacePins(content,updates){
 for(const {old,next} of updates){assert.match(old,sha);assert.match(next,sha);if(old!==next)content=content.replaceAll(old,next).replaceAll(old.slice(0,12),next.slice(0,12));}
 return content;
}
export function compatibleCatalog(old,newer){
 assert.equal(old.license,newer.license,'Upstream license changed');
 const before=new Map(old.records.map(r=>[r.id,r])),after=new Map(newer.records.map(r=>[r.id,r]));
 assert.equal(after.size,before.size,'Catalog size changed; review new forms/species');
 for(const [id,a] of before){const b=after.get(id);assert.ok(b,'Removed catalog ID '+id);for(const k of ['id','speciesId','identifier','isDefault','generation'])assert.equal(b[k],a[k],'Catalog identity or generation changed: '+id+' '+k);}
 return [...before.keys()].filter(id=>JSON.stringify(before.get(id))!==JSON.stringify(after.get(id)));
}
export function previewOnly(manifest,rights){
 return manifest.approval==='pending'&&manifest.productionOrigin===null&&manifest.routes.length===13&&manifest.routes.every(r=>!r.publicApproval&&!r.commercialApproval&&!r.indexing)&&rights.filter(r=>['species','sprites'].includes(r.asset_id)).length===2&&rights.filter(r=>['species','sprites'].includes(r.asset_id)).every(r=>r.allowed_public==='false'&&r.allowed_commercial==='false'&&['pending','blocked'].includes(r.status));
}
async function snapshot(){return JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',"import {loadCatalog} from './src/data/catalog-source.mjs';console.log(JSON.stringify(await loadCatalog()))"],{encoding:'utf8',maxBuffer:8*1024*1024,timeout:240000}));}
async function latest(repo,old){
 const meta=await api('repos/'+repo);const current=await api('repos/'+repo+'/commits/'+encodeURIComponent(meta.default_branch));assert.match(current.sha,sha);
 if(current.sha===old)return old;
 const compare=await api('repos/'+repo+'/compare/'+old+'...'+current.sha+'?per_page=1');
 assert.ok(compare.status==='ahead'||compare.status==='identical','Upstream history changed '+repo);
 return current.sha;
}
async function main(){
 const mode=process.argv[2]||'scan';assert.ok(['scan','prepare'].includes(mode));
 const report={schema:1,mode,checkedAt:new Date().toISOString(),origin,base:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),sources:{},health:{},status:'checking',changes:[],blocked:[]};
 await mkdir('qa-output',{recursive:true});
 try{
  const manifest=JSON.parse(await txt('docs/route-release-manifest.json'));const {csv,files}=await import('../src/data/catalog-source.mjs');const rights=csv(await txt('docs/ASSET_RIGHTS_REGISTER.csv'));
  assert.ok(previewOnly(manifest,rights),'Formal release rights/domain require explicit maintenance approval; no automatic preview-to-public transition');
  const info=await (await get(origin+'/build-info.json?maintenance='+Date.now())).json();
  const expectedLive=process.env.MAINTENANCE_LIVE_BASE||report.base;assert.match(expectedLive,sha);if(mode==='prepare')assert.equal(expectedLive,report.base,'Cannot override deployment identity for preparation');assert.equal(info.commit,expectedLive,'Live deployment is not the expected main revision');report.liveCommit=info.commit;assert.equal(info.routeCount,13);assert.equal(info.indexing,false);assert.equal(info.ads,false);
  for(const p of [...manifest.routes.map(r=>r.url),'/about/','/contact/','/credits/','/privacy/','/terms/']){
   const response=await get(origin+p);assert.match(response.headers.get('x-robots-tag')||'',/noindex/i);const html=await response.text();assert.match(html,/<h1\b/);assert.match(html,/noindex/);if(manifest.routes.some(r=>r.url===p)){assert.match(html,/application\/ld\+json/);assert.match(html,/meta name="description"/);assert.match(html,/Critter Slate/);}
  }report.health.pages=18;
  for(const name of ['pokemon_stats.json','pokemon_evolutions.json']){
   const response=await get('https://pogoapi.net/api/v1/'+name);const bytes=Buffer.from(await response.arrayBuffer());assert.ok(bytes.length<=4000000,'GO source too large');const data=JSON.parse(bytes);assert.ok(Array.isArray(data)&&data.length>0,'GO source empty');report.health[name]={rows:data.length,sha256:hash(bytes)};
  }
  const pins={};for(const [kind,file] of Object.entries(pinFiles)){const value=(await txt(file)).match(new RegExp('(?:const|let) '+pinNames[kind]+"='([a-f0-9]{40})'"))?.[1];assert.match(value||'',sha);pins[kind]=value;}
  const candidate={};for(const [kind,repo] of Object.entries(repos)){const old=pins[kind],next=await latest(repo,old);report.sources[kind]={repo,old,latest:next,changed:[]};candidate[kind]=old;if(old===next)continue;
   const license=kind==='art'?'LICENCE.txt':kind==='api'?'LICENSE.txt':'LICENSE.md';{const [a,b]=await Promise.all([raw(repo,old,license,200000),raw(repo,next,license,200000)]);assert.equal(hash(a),hash(b),'License notice changed: '+kind);}
   if(kind==='catalog'){
    const keys=[...new Set([...files,'pokemon_evolution','evolution_triggers','items','locations','moves','pokemon_moves','move_names','pokemon_move_methods','generations','regions'])].map(k=>k+'.csv');
    const [a,b]=await Promise.all([tree(repo,old,'data/v2/csv'),tree(repo,next,'data/v2/csv')]);assert.ok(sameCoverage(a,b,keys),'Data source file coverage changed');
    report.sources[kind].changed=changedEntries(a,b,keys);if(report.sources[kind].changed.length)candidate[kind]=next;
   }else if(kind==='api'){
    // Form IDs and moves are used, not the API repository code.
    const [a,b]=await Promise.all([tree(repo,old,'data/api/v2/pokemon'),tree(repo,next,'data/api/v2/pokemon')]);const keys=[...new Set([...a.keys(),...b.keys()])].filter(k=>/^\d+$/.test(k));
    assert.ok(sameCoverage(a,b,keys),'API form coverage changed; manual review');
    const changed=changedEntries(a,b,keys);report.sources[kind].changed=changed;assert.ok(changed.length<=100,'Large API form change; manual review');
    for(const id of changed){const [prior,updated]=await Promise.all([raw(repo,old,'data/api/v2/pokemon/'+id+'/index.json',4000000),raw(repo,next,'data/api/v2/pokemon/'+id+'/index.json',4000000)]);const a=JSON.parse(prior),b=JSON.parse(updated);assert.equal(b.id,a.id);assert.equal(b.name,a.name);assert.ok(Array.isArray(b.moves),'Invalid moves');}
    if(changed.length)candidate[kind]=next;
   }else{
    const ids=[...Array.from({length:1025},(_,i)=>i+1),...Array.from({length:326},(_,i)=>i+10001)].map(i=>i+'.png');let changed=[];
    for(const dir of ['sprites/pokemon/other/official-artwork','sprites/pokemon/other/official-artwork/shiny']){
     const [a,b]=await Promise.all([tree(repo,old,dir),tree(repo,next,dir)]);assert.ok(sameCoverage(a,b,ids),'Artwork coverage changed; manual review');
     const names=changedEntries(a,b,ids);changed.push(...names.map(n=>dir+'/'+n));assert.ok(changed.length<=100,'Large artwork change; manual review');
     for(const name of names){const bytes=await raw(repo,next,dir+'/'+name,4000000);assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a','Non-PNG artwork');}
    }report.sources[kind].changed=changed;if(changed.length)candidate[kind]=next;
   }
  }
  const updates=Object.keys(pins).filter(k=>pins[k]!==candidate[k]).map(k=>({kind:k,old:pins[k],next:candidate[k]}));
  report.changes=updates;
  if(!updates.length){report.status='unchanged';return;}
  if(mode==='scan'){report.status='candidate-detected';return;}
  const baseline=updates.some(u=>u.kind==='catalog')?await snapshot():null;
  // Replace only exact known pins and cache-key prefixes in tracked runtime/config/test sources, never historical documentation.
  for(const path of tracked().filter(p=>/^(src|scripts|tests|public)\//.test(p)&&/\.(?:ts|mts|mjs|astro|json|css|txt|svg)$/.test(p)&&p!=='scripts/semimonthly-maintenance.mjs'&&p!=='tests/maintenance-policy.test.ts')){
   const before=await txt(path),after=replacePins(before,updates);if(before!==after)await writeFile(path,after);
  }
  if(baseline){const after=await snapshot();report.changedCatalogIds=compatibleCatalog(baseline,after);
   const p='docs/ASSET_RIGHTS_REGISTER.csv',before=await txt(p);await writeFile(p,replacePins(before,updates.filter(u=>u.kind==='catalog')));}
  report.status='candidate-prepared';
 }catch(e){report.status='blocked';report.blocked.push(String(e.message||e));process.exitCode=1;}
 finally{await writeFile(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
