// Read-only production acceptance; usable against the isolated candidate in CI.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {readPublicReleaseCheck} from './public-release-check.mjs';
import {staticSponsorConfig,sponsorHtml} from './static-sponsorship.mjs';
import {adsenseVerificationConfig} from './adsense-verification.mjs';

export async function verifyPublic({origin,decision,expectedCommit,adsense=null,sponsor=null}){
 const coverage=JSON.parse(await readFile(new URL('../src/data/maintenance-coverage.json',import.meta.url),'utf8'));
 assert.equal(decision.ready,true);
 assert.match(expectedCommit,/^[a-f0-9]{40}$/i);
 const base=new URL(origin);
 assert.ok(base.protocol==='https:'||base.protocol==='http:'&&base.hostname==='127.0.0.1');
 assert.equal(base.pathname,'/');assert.ok(!base.username&&!base.password&&!base.search&&!base.hash);
 const rows=[];let info,provenance;
 const get=path=>{assert.ok(path.startsWith('/')&&!path.startsWith('//'));return fetch(new URL(path,base),{redirect:'manual',signal:AbortSignal.timeout(20000),headers:{'Cache-Control':'no-cache'}})};
 const check=async(path,validate)=>{try{const r=await get(path);await validate(r);rows.push({path,status:r.status,pass:true});}catch(e){rows.push({path,pass:false,error:String(e.message||e)});}};
 const ok=r=>assert.equal(r.status,200);
 await check('/build-info.json',async r=>{ok(r);info=await r.json();assert.equal(info.commit,expectedCommit.toLowerCase());assert.equal(info.profile,'public');assert.equal(info.origin,decision.origin);assert.equal(info.routeCount,13);assert.equal(info.ads,!!sponsor);if(sponsor){assert.equal(info.adMode,'static-sponsor');assert.deepEqual(info.adRoutes,sponsor.routes);}assert.equal(info.indexing,decision.plan.indexable.length>0);});
 await check('/data/provenance.json',async r=>{ok(r);assert.match(r.headers.get('x-robots-tag')||'',/noindex/i);assert.doesNotMatch(r.headers.get('cache-control')||'',/immutable/i);provenance=await r.json();assert.equal(provenance.pin,coverage.pins.catalog);assert.equal(provenance.catalog.records,coverage.records);assert.equal(provenance.evolution.rules,coverage.evolutionRules);assert.equal(provenance.catalog.quality.abilities.missing,coverage.missingAbilityIds.length);assert.deepEqual(provenance.catalog.quality.abilities.missingIds,coverage.missingAbilityIds);assert.equal(provenance.catalog.quality.abilities.defaultSpeciesMissing,0);});
 for(const [kind,field] of [['catalog','catalogSha256'],['evolution','evolutionSha256'],['egg-moves','eggMoveSha256']]){
  const item=provenance?.[kind==='egg-moves'?'eggMoves':kind];
  if(!item||!new RegExp('^/data/pokemon-'+kind+'-v[12]-'+coverage.pins.catalog.slice(0,12)+'-[a-f0-9]{64}\\.json$').test(item.url)){rows.push({path:kind,pass:false,error:'Invalid or absent versioned dataset path'});continue;}
  await check(item.url,async r=>{ok(r);assert.match(r.headers.get('cache-control')||'',/immutable/i);assert.match(r.headers.get('x-robots-tag')||'',/noindex/i);const bytes=Buffer.from(await r.arrayBuffer());const digest=createHash('sha256').update(bytes).digest('hex');assert.equal(digest,item.sha256);assert.equal(digest,info?.[field]);assert.ok(item.url.endsWith('-'+digest+'.json'));const json=JSON.parse(bytes.toString('utf8'));assert.equal(json.pin,provenance.pin);assert.equal(kind==='catalog'?json.records.length:kind==='evolution'?json.rules.length:json.rows.length,kind==='catalog'?coverage.records:kind==='evolution'?coverage.evolutionRules:item.rows);});
 }
 if(provenance?.learnsets){const item=provenance.learnsets;let idx;
 await check(item.url,async r=>{ok(r);assert.match(item.url,new RegExp('^/data/pokemon-learnset-index-v1-'+coverage.pins.catalog.slice(0,12)+'-[a-f0-9]{64}\\.json);assert.match(r.headers.get('cache-control')||'',/immutable/i);assert.match(r.headers.get('x-robots-tag')||'',/noindex/i);const bytes=Buffer.from(await r.arrayBuffer()),hash=createHash('sha256').update(bytes).digest('hex');assert.equal(hash,item.sha256);assert.equal(hash,info.learnsetSha256);idx=JSON.parse(bytes);assert.equal(idx.pin,provenance.pin);assert.equal(Object.keys(idx.files).length,item.forms);assert.equal(item.forms,coverage.records);});
 if(idx)for(const id of [1,25,150,coverage.defaultSpecies]){const path=idx.files[id];await check(path,async r=>{ok(r);assert.match(path,new RegExp('^/data/pokemon-learnset-'+id+'-[a-f0-9]{64}\\.json$'));const bytes=Buffer.from(await r.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),path.split('-').at(-1).slice(0,-5));assert.equal(JSON.parse(bytes).id,id);});}
 }else rows.push({path:'/data/provenance.json#learnsets',pass:false,error:'Learnset index missing'});
 if(provenance?.media){
 const media=provenance.media;let entries=[];
 await check(media.url,async r=>{ok(r);assert.match(media.url,/^\/data\/media-index-[a-f0-9]{64}\.json$/);assert.match(r.headers.get('cache-control')||'',/immutable/i);assert.match(r.headers.get('x-robots-tag')||'',/noindex/i);const bytes=Buffer.from(await r.arrayBuffer());const hash=createHash('sha256').update(bytes).digest('hex');assert.equal(hash,media.sha256);assert.equal(hash,info.mediaSha256);assert.ok(media.url.endsWith(hash+'.json'));const payload=JSON.parse(bytes.toString('utf8'));assert.equal(payload.schema,1);assert.ok(Array.isArray(payload.rows)&&payload.rows.length<=4053);for(const row of payload.rows){assert.ok(Number.isInteger(row.id)&&row.id>0);assert.ok(['image','shiny','cry'].includes(row.kind));assert.match(row.url,/^\/media\/[a-f0-9]{64}\.(png|jpg|webp|ogg|wav)$/);}assert.equal(new Set(payload.rows.map(r=>r.id+':'+r.kind)).size,payload.rows.length);for(const kind of ['image','shiny','cry'])assert.equal(payload.rows.filter(r=>r.kind===kind).length,media.counts[kind]);entries=payload.rows;});
 for(const kind of ['image','shiny','cry']){const item=entries.find(r=>r.kind===kind);if(item)await check(item.url,async r=>{ok(r);assert.match(r.headers.get('cache-control')||'',/immutable/i);assert.match(r.headers.get('x-robots-tag')||'',/noindex/i);const bytes=Buffer.from(await r.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),item.url.split('/').at(-1).split('.')[0]);});}
 }else if(info?.mediaSha256)rows.push({path:'/data/provenance.json#media',pass:false,error:'Media index missing'});
 for(const route of decision.plan.routes)await check(route.url,async r=>{ok(r);assert.match(r.headers.get('content-security-policy')||'',/(?:^|;)\s*script-src 'self'\s*(?:;|$)/);assert.doesNotMatch(r.headers.get('x-robots-tag')||'',/noindex/i);const html=await r.text();assert.ok(html.includes('rel="canonical" href="'+route.canonical+'"'));assert.ok(html.includes('property="og:url" content="'+route.canonical+'"'));assert.ok(html.includes('name="robots" content="'+(route.indexReady?'index,follow':'noindex,follow')+'"'));assert.equal([...html.matchAll(/<h1\b/gi)].length,1);if(provenance?.media&&['G01','G02','G04','G05','G11'].includes(route.id))assert.ok(html.includes('name="atlas-default-media" content="'+provenance.media.url+'"'));assert.doesNotMatch(html,/opt-in game data/i);assert.doesNotMatch(html,/googlesyndication|adsterra|google-analytics\.com|PokeAPI\/sprites/i);if(sponsor?.routes.includes(route.id)){assert.ok(html.includes(sponsorHtml(sponsor)));}else{assert.doesNotMatch(html,/data-static-sponsor=/);}if(route.url==='/'&&adsense)assert.ok(html.includes(adsense.meta));});
 await check('/sitemap.xml',async r=>{ok(r);assert.deepEqual([... (await r.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]).sort(),decision.plan.indexable.slice().sort());});
 await check('/robots.txt',async r=>{ok(r);const t=await r.text();assert.doesNotMatch(t,/Disallow:\s*\/\s*$/m);if(decision.plan.indexable.length)assert.ok(t.includes('Sitemap: '+decision.origin+'/sitemap.xml'));});
 await check('/contact/',async r=>{ok(r);assert.ok((await r.text()).includes('mailto:'+decision.contactEmail));});
 await check('/credits/',async r=>{ok(r);assert.ok((await r.text()).includes('href="/data/provenance.json"'));});
 if(adsense)await check('/ads.txt',async r=>{ok(r);assert.equal(await r.text(),adsense.adsTxt);});
 await check('/__deployment-check-missing-page__/',r=>assert.equal(r.status,404));
 return {origin:base.origin,expectedCommit,checkedAt:new Date().toISOString(),rows,pass:rows.every(r=>r.pass)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const decision=await readPublicReleaseCheck();
 if(!decision.ready)throw Error('Actual release inputs are not ready: '+decision.blockers.join('; '));
 const report=await verifyPublic({origin:decision.origin,decision,expectedCommit:process.argv[2]||'',adsense:adsenseVerificationConfig(process.env),sponsor:staticSponsorConfig(process.env.STATIC_SPONSORSHIP_JSON,decision)});
 await mkdir('qa-output',{recursive:true});await writeFile('qa-output/public-deployment-verification.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));if(!report.pass)process.exitCode=1;
}
));assert.match(r.headers.get('cache-control')||'',/immutable/i);assert.match(r.headers.get('x-robots-tag')||'',/noindex/i);const bytes=Buffer.from(await r.arrayBuffer()),hash=createHash('sha256').update(bytes).digest('hex');assert.equal(hash,item.sha256);assert.equal(hash,info.learnsetSha256);idx=JSON.parse(bytes);assert.equal(idx.pin,provenance.pin);assert.equal(Object.keys(idx.files).length,item.forms);assert.equal(item.forms,coverage.records);});
 if(idx)for(const id of [1,25,150,1025]){const path=idx.files[id];await check(path,async r=>{ok(r);assert.match(path,new RegExp('^/data/pokemon-learnset-'+id+'-[a-f0-9]{64}\\.json$'));const bytes=Buffer.from(await r.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),path.split('-').at(-1).slice(0,-5));assert.equal(JSON.parse(bytes).id,id);});}
 }else rows.push({path:'/data/provenance.json#learnsets',pass:false,error:'Learnset index missing'});
 if(provenance?.media){
 const media=provenance.media;let entries=[];
 await check(media.url,async r=>{ok(r);assert.match(media.url,/^\/data\/media-index-[a-f0-9]{64}\.json$/);assert.match(r.headers.get('cache-control')||'',/immutable/i);assert.match(r.headers.get('x-robots-tag')||'',/noindex/i);const bytes=Buffer.from(await r.arrayBuffer());const hash=createHash('sha256').update(bytes).digest('hex');assert.equal(hash,media.sha256);assert.equal(hash,info.mediaSha256);assert.ok(media.url.endsWith(hash+'.json'));const payload=JSON.parse(bytes.toString('utf8'));assert.equal(payload.schema,1);assert.ok(Array.isArray(payload.rows)&&payload.rows.length<=4053);for(const row of payload.rows){assert.ok(Number.isInteger(row.id)&&row.id>0);assert.ok(['image','shiny','cry'].includes(row.kind));assert.match(row.url,/^\/media\/[a-f0-9]{64}\.(png|jpg|webp|ogg|wav)$/);}assert.equal(new Set(payload.rows.map(r=>r.id+':'+r.kind)).size,payload.rows.length);for(const kind of ['image','shiny','cry'])assert.equal(payload.rows.filter(r=>r.kind===kind).length,media.counts[kind]);entries=payload.rows;});
 for(const kind of ['image','shiny','cry']){const item=entries.find(r=>r.kind===kind);if(item)await check(item.url,async r=>{ok(r);assert.match(r.headers.get('cache-control')||'',/immutable/i);assert.match(r.headers.get('x-robots-tag')||'',/noindex/i);const bytes=Buffer.from(await r.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),item.url.split('/').at(-1).split('.')[0]);});}
 }else if(info?.mediaSha256)rows.push({path:'/data/provenance.json#media',pass:false,error:'Media index missing'});
 for(const route of decision.plan.routes)await check(route.url,async r=>{ok(r);assert.match(r.headers.get('content-security-policy')||'',/(?:^|;)\s*script-src 'self'\s*(?:;|$)/);assert.doesNotMatch(r.headers.get('x-robots-tag')||'',/noindex/i);const html=await r.text();assert.ok(html.includes('rel="canonical" href="'+route.canonical+'"'));assert.ok(html.includes('property="og:url" content="'+route.canonical+'"'));assert.ok(html.includes('name="robots" content="'+(route.indexReady?'index,follow':'noindex,follow')+'"'));assert.equal([...html.matchAll(/<h1\b/gi)].length,1);if(provenance?.media&&['G01','G02','G04','G05','G11'].includes(route.id))assert.ok(html.includes('name="atlas-default-media" content="'+provenance.media.url+'"'));assert.doesNotMatch(html,/opt-in game data/i);assert.doesNotMatch(html,/googlesyndication|adsterra|google-analytics\.com|PokeAPI\/sprites/i);if(sponsor?.routes.includes(route.id)){assert.ok(html.includes(sponsorHtml(sponsor)));}else{assert.doesNotMatch(html,/data-static-sponsor=/);}if(route.url==='/'&&adsense)assert.ok(html.includes(adsense.meta));});
 await check('/sitemap.xml',async r=>{ok(r);assert.deepEqual([... (await r.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]).sort(),decision.plan.indexable.slice().sort());});
 await check('/robots.txt',async r=>{ok(r);const t=await r.text();assert.doesNotMatch(t,/Disallow:\s*\/\s*$/m);if(decision.plan.indexable.length)assert.ok(t.includes('Sitemap: '+decision.origin+'/sitemap.xml'));});
 await check('/contact/',async r=>{ok(r);assert.ok((await r.text()).includes('mailto:'+decision.contactEmail));});
 await check('/credits/',async r=>{ok(r);assert.ok((await r.text()).includes('href="/data/provenance.json"'));});
 if(adsense)await check('/ads.txt',async r=>{ok(r);assert.equal(await r.text(),adsense.adsTxt);});
 await check('/__deployment-check-missing-page__/',r=>assert.equal(r.status,404));
 return {origin:base.origin,expectedCommit,checkedAt:new Date().toISOString(),rows,pass:rows.every(r=>r.pass)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const decision=await readPublicReleaseCheck();
 if(!decision.ready)throw Error('Actual release inputs are not ready: '+decision.blockers.join('; '));
 const report=await verifyPublic({origin:decision.origin,decision,expectedCommit:process.argv[2]||'',adsense:adsenseVerificationConfig(process.env),sponsor:staticSponsorConfig(process.env.STATIC_SPONSORSHIP_JSON,decision)});
 await mkdir('qa-output',{recursive:true});await writeFile('qa-output/public-deployment-verification.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));if(!report.pass)process.exitCode=1;
}
