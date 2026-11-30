// Read-only upstream inspection by default. Never execute upstream code or copy third-party art.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const sha=/^[a-f0-9]{40}$/;
const repos={catalog:'PokeAPI/pokeapi',api:'PokeAPI/api-data',art:'PokeAPI/sprites'};
import {siteBrand} from '../src/config/site-brand.mjs';
import {assertHostedIndexInfo,assertHostedIndexPage,assertHostedSitemap} from './hosted-index-policy.mjs';
const origin=siteBrand.previewOrigin;
const origins=[siteBrand.confirmedOrigin,siteBrand.previewOrigin];
const out='qa-output/maintenance.json';
const coverageFile='src/data/maintenance-coverage.json';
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
 assert.equal(before.size,old.records.length,'Duplicate baseline IDs');assert.equal(after.size,newer.records.length,'Duplicate candidate IDs');assert.ok(after.size>=before.size&&after.size-before.size<=100,'Removal or oversized catalog change');
 for(const [id,a] of before){const b=after.get(id);assert.ok(b,'Removed catalog ID '+id);for(const k of ['id','speciesId','identifier','isDefault','generation'])assert.equal(b[k],a[k],'Catalog identity or generation changed: '+id+' '+k);}
 for(const [id,b] of after){if(before.has(id))continue;assert.ok(Number.isSafeInteger(id)&&id>0&&b.generation>=1&&b.generation<=9,'Unsupported new catalog identity/generation');assert.ok(b.isDefault?(b.generation===9&&b.id===b.speciesId):after.get(b.speciesId)?.isDefault===true,'New species outside supported generation or orphan form');assert.ok(Array.isArray(b.types)&&b.types.length>0&&Array.isArray(b.stats)&&b.stats.length===6,'Incomplete new record');}
 return [...after.keys()].filter(id=>!before.has(id)||JSON.stringify(before.get(id))!==JSON.stringify(after.get(id)));
}
export function previewOnly(manifest,rights){
 return manifest.approval==='pending'&&(manifest.productionOrigin===null||manifest.productionOrigin===siteBrand.confirmedOrigin)&&manifest.routes.length===13&&manifest.routes.every(r=>!r.publicApproval&&!r.commercialApproval&&!r.indexing)&&rights.filter(r=>['species','sprites'].includes(r.asset_id)).length===2&&rights.filter(r=>['species','sprites'].includes(r.asset_id)).every(r=>r.allowed_public==='false'&&r.allowed_commercial==='false'&&['pending','blocked'].includes(r.status));
}
export function additionsOnly(a,b,keys){return keys.every(k=>!a.has(k)||b.has(k));}
// Audit precisely the fields used by egg-move-source.ts; unrelated sprite URLs,
// other unused fields and ordering changes must not count as rule changes.
export function projectApiForm(data,id){
 assert.equal(data?.id,Number(id),'API form identity mismatch: '+id);
 assert.ok(typeof data.name==='string'&&/^[a-z0-9-]+$/.test(data.name),'Invalid API form name: '+id);
 assert.ok(Array.isArray(data.moves),'Invalid moves: '+id);
 const rows=[];
 for(const m of data.moves){
  assert.ok(typeof m.move?.name==='string'&&m.move.name.length>0&&m.move.name.length<150&&Array.isArray(m.version_group_details),'Invalid source move: '+id);
  for(const v of m.version_group_details){
   const version=v.version_group?.name,method=v.move_learn_method?.name,level=v.level_learned_at;
   assert.ok(typeof version==='string'&&/^[a-z0-9-]+$/.test(version)&&typeof method==='string'&&/^[a-z0-9-]+$/.test(method)&&Number.isInteger(level)&&level>=0&&level<=100,'Invalid source move detail: '+id);
   rows.push(JSON.stringify([version,method,m.move.name,level]));assert.ok(rows.length<=50000,'Excessive learnset rows: '+id);
  }
 }
 return {id:Number(id),name:data.name,rows:rows.sort()};
}
export function compareApiForm(oldData,newData,id){
 const next=projectApiForm(newData,id);
 if(!oldData)return 'added';
 const prev=projectApiForm(oldData,id);
 assert.equal(next.name,prev.name,'API form name changed: '+id);
 return JSON.stringify(prev.rows)===JSON.stringify(next.rows)?'unchanged':'changed';
}
export async function auditApiFormChanges(ids,hasPrevious,load){
 assert.ok(ids.length<=512,'Large raw API change exceeds audit budget; manual review');
 const semantic=[],unchanged=[],added=[];
 // Eight forms per batch; each raw file remains subject to its existing 4 MB cap.
 for(let i=0;i<ids.length;i+=8){
  const checked=await Promise.all(ids.slice(i,i+8).map(async id=>{
   const [before,after]=await Promise.all([hasPrevious(id)?load(id,'old'):null,load(id,'next')]);
   return {id,status:compareApiForm(before,after,id)};
  }));
  for(const {id,status} of checked){if(status==='unchanged')unchanged.push(id);else{semantic.push(id);if(status==='added')added.push(id);}}
 }
 return {semantic,unchanged,added};
}
export function coverageFrom(snapshot,evolutionRows,normal,shiny){
 const ids=snapshot.records.map(r=>r.id),defaults=snapshot.records.filter(r=>r.isDefault),forms=snapshot.records.filter(r=>!r.isDefault);
 assert.ok(defaults.every((r,i)=>r.id===i+1)&&forms.every((r,i)=>r.id===10001+i),'Non-contiguous identity ranges require manual review');
 assert.ok(Number.isSafeInteger(evolutionRows)&&evolutionRows>0,'Invalid evolution coverage');
 return {records:ids.length,defaultSpecies:defaults.length,alternateVarieties:forms.length,evolutionRules:evolutionRows,normalMissing:ids.filter(id=>!normal.has(id+'.png')),shinyMissing:ids.filter(id=>!shiny.has(id+'.png')),missingAbilityIds:snapshot.records.filter(r=>!r.abilities.length).map(r=>r.id),csvRows:Object.fromEntries(['pokemon_dex_numbers','pokedexes','pokedex_version_groups','version_groups','pokemon_stats_past'].map(k=>[k,snapshot.manifest[k].rows]))};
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
  const expectedLive=process.env.MAINTENANCE_LIVE_BASE||report.base;assert.match(expectedLive,sha);if(mode==='prepare')assert.equal(expectedLive,report.base,'Cannot override deployment identity for preparation');
  report.health.origins={};
  for(const liveOrigin of origins){
   const info=await (await get(liveOrigin+'/build-info.json?maintenance='+Date.now())).json();
   assert.equal(info.commit,expectedLive,'Live deployment is not the expected main revision: '+liveOrigin);assertHostedIndexInfo(info);
   const pages=[...manifest.routes.map(r=>r.url),'/about/','/contact/','/credits/','/privacy/','/terms/'];
   for(const p of pages){
    const response=await get(liveOrigin+p);const html=await response.text();assert.match(html,/<h1\b/);assertHostedIndexPage(info,liveOrigin,p,response.headers.get('x-robots-tag'),html);if(manifest.routes.some(r=>r.url===p)){assert.match(html,/application\/ld\+json/);assert.match(html,/meta name="description"/);assert.match(html,/Critter Slate/);}
   }
   if(info.indexing)assertHostedSitemap(await (await get(liveOrigin+'/sitemap.xml')).text(),pages);
   report.health.origins[liveOrigin]={commit:info.commit,pages:pages.length,indexing:info.indexing&&liveOrigin===siteBrand.confirmedOrigin,pass:true};
  }
  report.liveCommit=expectedLive;report.health.pages=18;

  const goRows=[];
  for(const name of ['pokemon_stats.json','pokemon_evolutions.json']){
   const response=await get('https://pogoapi.net/api/v1/'+name);const bytes=Buffer.from(await response.arrayBuffer());assert.ok(bytes.length<=4000000,'GO source too large');const data=JSON.parse(bytes);assert.ok(Array.isArray(data)&&data.length>0,'GO source empty');report.health[name]={rows:data.length,sha256:hash(bytes)};goRows.push(data);
  }
  const {auditGo}=await import('./go-maintenance.mjs');report.health.go=auditGo(...goRows);

  const version=JSON.parse(await txt(coverageFile));const {pins,previousCatalogPins,...coverage}=version;
  for(const k of Object.keys(repos))assert.match(pins[k],sha);assert.ok(Array.isArray(previousCatalogPins)&&previousCatalogPins.every(p=>sha.test(p)));
  // Check the actual pinned resources even when upstream HEAD has not changed.
  const checkedSnapshot=await snapshot();
  const oldEvolution=csv((await raw(repos.catalog,pins.catalog,'data/v2/csv/pokemon_evolution.csv')).toString('utf8'));
  assert.equal(new Set(oldEvolution.map(r=>r.id)).size,oldEvolution.length,'Duplicate pinned evolution IDs');
  const oldArtTrees=await Promise.all(['sprites/pokemon/other/official-artwork','sprites/pokemon/other/official-artwork/shiny'].map(dir=>tree(repos.art,pins.art,dir)));
  const observed=coverageFrom(checkedSnapshot,oldEvolution.length,...oldArtTrees);
  assert.deepEqual(observed,coverage,'Pinned data coverage differs from recorded baseline');
  for(const id of [1,25,150]){const form=JSON.parse(await raw(repos.api,pins.api,'data/api/v2/pokemon/'+id+'/index.json',4000000));assert.equal(form.id,id);assert.ok(Array.isArray(form.moves),'Pinned form moves unavailable');
   for(const dir of ['sprites/pokemon/other/official-artwork','sprites/pokemon/other/official-artwork/shiny']){const bytes=await raw(repos.art,pins.art,dir+'/'+id+'.png',4000000);assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a','Invalid pinned reference PNG');}
  }
  report.health.pinned={records:observed.records,defaultSpecies:observed.defaultSpecies,alternateVarieties:observed.alternateVarieties,evolutionRules:observed.evolutionRules,normalMissing:observed.normalMissing,shinyMissing:observed.shinyMissing,pngSignatureSamples:6,apiFormSamples:3};
  let nextArtTrees=null;const candidate={};for(const [kind,repo] of Object.entries(repos)){const old=pins[kind],next=await latest(repo,old);report.sources[kind]={repo,old,latest:next,changed:[]};candidate[kind]=old;if(old===next)continue;
   const license=kind==='art'?'LICENCE.txt':kind==='api'?'LICENSE.txt':'LICENSE.md';{const [a,b]=await Promise.all([raw(repo,old,license,200000),raw(repo,next,license,200000)]);assert.equal(hash(a),hash(b),'License notice changed: '+kind);}
   if(kind==='catalog'){
    const keys=[...new Set([...files,'pokemon_evolution','evolution_triggers','items','locations','moves','pokemon_moves','move_names','pokemon_move_methods','generations','regions'])].map(k=>k+'.csv');
    const [a,b]=await Promise.all([tree(repo,old,'data/v2/csv'),tree(repo,next,'data/v2/csv')]);assert.ok(sameCoverage(a,b,keys),'Data source file coverage changed');
    report.sources[kind].changed=changedEntries(a,b,keys);if(report.sources[kind].changed.length){for(const name of report.sources[kind].changed){const [oldBytes,newBytes]=await Promise.all([raw(repo,old,'data/v2/csv/'+name),raw(repo,next,'data/v2/csv/'+name)]);assert.equal(newBytes.toString('utf8').split(/\r?\n/,1)[0],oldBytes.toString('utf8').split(/\r?\n/,1)[0],'Changed CSV schema: '+name);}candidate[kind]=next;}
   }else if(kind==='api'){
    // Form IDs and moves are used, not the API repository code.
    const [a,b]=await Promise.all([tree(repo,old,'data/api/v2/pokemon'),tree(repo,next,'data/api/v2/pokemon')]);const keys=[...new Set([...a.keys(),...b.keys()])].filter(k=>/^\d+$/.test(k));
    assert.ok(additionsOnly(a,b,keys),'API form removal; manual review');
    const changed=changedEntries(a,b,keys);report.sources[kind].changed=changed;
    let totalBytes=0;const diff=await auditApiFormChanges(changed,id=>a.has(id),async(id,side)=>{
     const bytes=await raw(repo,side==='old'?old:next,'data/api/v2/pokemon/'+id+'/index.json',4000000);
     totalBytes+=bytes.length;assert.ok(totalBytes<=512*1024*1024,'API form audit transfer budget exceeded');return JSON.parse(bytes);
    });
    report.sources[kind].audit={...diff,rawChanged:changed.length,bytes:totalBytes};
    assert.ok(diff.semantic.length<=100,'Large API learnset or identity change; manual review');
    // A fully audited revision can advance even when only unused fields changed.
    // Full candidate CI and the unchanged live-base gate are still required.
    if(changed.length)candidate[kind]=next;
   }else{
    let changed=[];nextArtTrees=[];
    for(const dir of ['sprites/pokemon/other/official-artwork','sprites/pokemon/other/official-artwork/shiny']){
     const [a,b]=await Promise.all([tree(repo,old,dir),tree(repo,next,dir)]);const ids=[...new Set([...a.keys(),...b.keys()])].filter(n=>/^\d+\.png$/.test(n));assert.ok(additionsOnly(a,b,ids),'Artwork removed; manual review');nextArtTrees.push(b);
     const names=changedEntries(a,b,ids);changed.push(...names.map(n=>dir+'/'+n));assert.ok(changed.length<=100,'Large artwork change; manual review');
     for(const name of names){const bytes=await raw(repo,next,dir+'/'+name,4000000);assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a','Non-PNG artwork');}
    }report.sources[kind].changed=changed;if(changed.length)candidate[kind]=next;
   }
  }
  const updates=Object.keys(pins).filter(k=>pins[k]!==candidate[k]).map(k=>({kind:k,old:pins[k],next:candidate[k]}));
  report.changes=updates;
  if(!updates.length){report.status='unchanged';return;}
  if(mode==='scan'){report.status='candidate-detected';return;}
  const baseline=updates.some(u=>u.kind==='catalog'||u.kind==='art')?checkedSnapshot:null;
  // All runtime/test counts and source pins read one JSON manifest. Prepare the provisional
  // candidate counts needed to parse new data; never rewrite numerical literals in source.
  let provisional={...version,pins:{...candidate},previousCatalogPins:[...previousCatalogPins]};
  if(candidate.catalog!==pins.catalog){
   const next=candidate.catalog,csvRows={};for(const k of Object.keys(coverage.csvRows)){const a=csv((await raw(repos.catalog,pins.catalog,'data/v2/csv/'+k+'.csv')).toString('utf8')),b=csv((await raw(repos.catalog,next,'data/v2/csv/'+k+'.csv')).toString('utf8'));if(['version_groups','pokedexes','pokedex_version_groups'].includes(k))assert.deepEqual(b,a,'Game/version rule changes need manual review: '+k);csvRows[k]=b.length;}
   provisional.csvRows=csvRows;provisional.previousCatalogPins=[pins.catalog,...previousCatalogPins.filter(p=>p!==pins.catalog)];
  }
  await writeFile(coverageFile,JSON.stringify(provisional,null,2)+'\n');
  if(baseline){const after=await snapshot();report.changedCatalogIds=compatibleCatalog(baseline,after);
   const evolutionRows=csv((await raw(repos.catalog,candidate.catalog,'data/v2/csv/pokemon_evolution.csv')).toString('utf8')).length;
   const [normal,shiny]=nextArtTrees||await Promise.all(['sprites/pokemon/other/official-artwork','sprites/pokemon/other/official-artwork/shiny'].map(dir=>tree(repos.art,candidate.art,dir)));
   const nextCoverage=coverageFrom(after,evolutionRows,normal,shiny);assert.ok(nextCoverage.defaultSpecies>=coverage.defaultSpecies&&nextCoverage.alternateVarieties>=coverage.alternateVarieties,'Catalog removal');
   assert.ok(nextCoverage.missingAbilityIds.every(id=>coverage.missingAbilityIds.includes(id)),'New missing abilities require review');
   assert.ok(nextCoverage.normalMissing.every(id=>id>nextCoverage.defaultSpecies),'Default species artwork incomplete; manual review');
   assert.ok(nextCoverage.shinyMissing.every(id=>id>nextCoverage.defaultSpecies),'Default shiny artwork incomplete; manual review');
   // New records need API data before they can become a supported tool record.
   const apiForms=await tree(repos.api,candidate.api,'data/api/v2/pokemon');const oldIds=new Set(baseline.records.map(r=>r.id));for(const record of after.records.filter(r=>!oldIds.has(r.id))){assert.ok(apiForms.has(String(record.id)),'Missing API form '+record.id);const form=JSON.parse(await raw(repos.api,candidate.api,'data/api/v2/pokemon/'+record.id+'/index.json',4000000));assert.equal(form.id,record.id);assert.equal(form.name,record.identifier);assert.ok(Array.isArray(form.moves),'Missing learnset');}
   await writeFile(coverageFile,JSON.stringify({...nextCoverage,pins:provisional.pins,previousCatalogPins:provisional.previousCatalogPins},null,2)+'\n');report.coverage=nextCoverage;
  }
  const p='docs/ASSET_RIGHTS_REGISTER.csv',before=await txt(p);await writeFile(p,replacePins(before,updates));
  report.status='candidate-prepared';
 }catch(e){report.status='blocked';report.blocked.push(String(e.message||e));process.exitCode=1;}
 finally{await writeFile(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
