import {coverage} from '../src/data/catalog-version.mjs';
// Private, loopback-only review bundle. Never writes dist, public or a deployment artifact.
import {cp,mkdir,readFile,writeFile,rm,access} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {loadCatalog,pin,files} from '../src/data/catalog-source.mjs';
import {loadEvolutionSource,normalizeEvolutionRules,validEvolutionSnapshot} from '../src/lib/evolution-source.ts';
import {loadEggSource,eggMovesFor} from '../src/lib/egg-move-source.ts';
const root=resolve('.private-static-review'),site=join(root,'site'),dist=resolve('dist');
const info=JSON.parse(await readFile(join(dist,'build-info.json'),'utf8'));
assert.equal(info.profile,'private-preview');assert.equal(info.routeCount,13);assert.equal(info.ads,false);assert.equal(info.indexing,false);
const ledger=JSON.parse(await readFile('docs/keyword-ledger-v15.json','utf8'));
const paths=[...new Set(ledger.rows.map(r=>r.url))];assert.equal(paths.length,13);
try{await access(join(dist,'data'));throw Error('Unexpected existing data directory in ordinary build');}catch(e){if(e.code!=='ENOENT')throw e;}
const snapshot=await loadCatalog();
assert.equal(snapshot.pin,pin);assert.equal(snapshot.schema,2);assert.equal(snapshot.records.length,coverage.records);assert.equal(snapshot.records.filter(r=>r.isDefault).length,coverage.defaultSpecies);
assert.equal(snapshot.license,await readFile('public/notices/pokeapi-license.txt','utf8'));
assert.deepEqual(Object.keys(snapshot.manifest),[...files,'license']);
for(const v of Object.values(snapshot.manifest))assert.match(v.sha256,/^[a-f0-9]{64}$/);
// Only normalized fields used by the existing tools. No artwork, flavor text, audio or raw CSV.
const text=JSON.stringify({schema:2,source:snapshot.source,pin,records:snapshot.records})+'\n';
const sha256=createHash('sha256').update(text).digest('hex');
assert.ok(Buffer.byteLength(text)<=2500000,'Catalog exceeds browser storage budget');
const filename='pokemon-catalog-v2-'+pin.slice(0,12)+'-'+sha256+'.json',url='/data/'+filename;
const evolutionSource=await loadEvolutionSource();
const evolution={schema:1,pin,rules:normalizeEvolutionRules(evolutionSource.tables,snapshot.records)};
assert.ok(validEvolutionSnapshot(evolution),'Unexpected normalized evolution coverage');
const evolutionText=JSON.stringify(evolution)+'\n';
assert.ok(Buffer.byteLength(evolutionText)<=1000000,'Evolution snapshot exceeds budget');
const evolutionHash=createHash('sha256').update(evolutionText).digest('hex');
const evolutionFilename='pokemon-evolution-v1-'+pin.slice(0,12)+'-'+evolutionHash+'.json',evolutionUrl='/data/'+evolutionFilename;
const egg=await loadEggSource(new Set(snapshot.records.map(r=>r.id)),true);
const bulba=eggMovesFor(egg.snapshot,1);
assert.deepEqual([...bulba['scarlet-violet']].sort(),['Curse','Ingrain','Petal Dance','Toxic'].sort());
const eggText=JSON.stringify(egg.snapshot)+'\n';assert.ok(Buffer.byteLength(eggText)<=4000000);
const eggHash=createHash('sha256').update(eggText).digest('hex'),eggFilename='pokemon-egg-moves-v1-'+pin.slice(0,12)+'-'+eggHash+'.json',eggUrl='/data/'+eggFilename;
await rm(root,{recursive:true,force:true});await mkdir(root,{recursive:true});await cp(dist,site,{recursive:true});
await mkdir(join(site,'data'));await writeFile(join(site,'data',filename),text);await writeFile(join(site,'data',evolutionFilename),evolutionText);await writeFile(join(site,'data',eggFilename),eggText);
const learnFiles={};let learnRows=0,learnBytes=0;assert.equal(egg.learnsets.size,coverage.records);
for(const [id,rows] of egg.learnsets){const payload=JSON.stringify({schema:1,pin,id,rows})+'\n';assert.ok(Buffer.byteLength(payload)<=2000000);const hash=createHash('sha256').update(payload).digest('hex'),file='pokemon-learnset-'+id+'-'+hash+'.json';await writeFile(join(site,'data',file),payload);learnFiles[id]='/data/'+file;learnRows+=rows.length;learnBytes+=Buffer.byteLength(payload);}
assert.ok(learnRows>100000&&learnBytes<100000000);
const learnText=JSON.stringify({schema:1,pin,files:learnFiles})+'\n',learnHash=createHash('sha256').update(learnText).digest('hex'),learnFilename='pokemon-learnset-index-v1-'+pin.slice(0,12)+'-'+learnHash+'.json',learnUrl='/data/'+learnFilename;await writeFile(join(site,'data',learnFilename),learnText);
const learnsets={url:learnUrl,sha256:learnHash,forms:Object.keys(learnFiles).length,rows:learnRows,bytes:learnBytes,sourceManifest:egg.manifest};
for(const path of paths){
 const file=join(site,path,'index.html');const html=await readFile(file,'utf8');
 assert.ok(html.includes('</head>')&&!html.includes('atlas-static-catalog'),'Unexpected catalog marker');
 await writeFile(file,html.replace('</head>','<meta name="atlas-static-catalog" content="'+url+'"><meta name="atlas-static-evolution" content="'+evolutionUrl+'"><meta name="atlas-static-egg-moves" content="'+eggUrl+'"><meta name="atlas-static-learnsets" content="'+learnUrl+'"></head>'));
}
const privacy=join(site,'privacy/index.html');const original=await readFile(privacy,'utf8');await writeFile(privacy,original.replace('<h1>Privacy</h1>','<h1>Privacy</h1><p><strong>Isolated static-catalog review:</strong> the primary catalog loads from this local origin automatically. No source CSV requests are made for the core catalog. A separate data-mode choice and versioned snapshot are stored locally. Evolution conditions and egg moves also load from this origin on demand. The optional GO request described below remains external.</p>'));
const missingAbilityIds=snapshot.records.filter(r=>!r.abilities.length).map(r=>r.id);
assert.deepEqual(missingAbilityIds,coverage.missingAbilityIds,'Pinned source ability coverage changed; review the source rather than infer values');
const quality={abilities:{recorded:snapshot.records.length-missingAbilityIds.length,missing:missingAbilityIds.length,missingIds:missingAbilityIds,defaultSpeciesMissing:snapshot.records.filter(r=>r.isDefault&&!r.abilities.length).length}};
const report={quality,learnsets,schema:1,profile:'loopback-review-only',deployable:false,source:snapshot.source,pin,sha256,url,records:coverage.records,defaultSpecies:coverage.defaultSpecies,alternateVarieties:coverage.alternateVarieties,bytes:Buffer.byteLength(text),gzipBytes:gzipSync(text).length,sourceManifest:snapshot.manifest,evolution:{url:evolutionUrl,sha256:evolutionHash,rules:evolution.rules.length,bytes:Buffer.byteLength(evolutionText),gzipBytes:gzipSync(evolutionText).length,sourceManifest:evolutionSource.manifest},eggMoves:{url:eggUrl,sha256:eggHash,rows:egg.snapshot.rows.length,bytes:Buffer.byteLength(eggText),gzipBytes:gzipSync(eggText).length,sourceManifest:egg.manifest}};
await writeFile(join(root,'manifest.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({profile:report.profile,deployable:false,pin,sha256,records:report.records,defaultSpecies:report.defaultSpecies,alternateVarieties:report.alternateVarieties,bytes:report.bytes,gzipBytes:report.gzipBytes,quality:report.quality,evolutionRules:report.evolution.rules,evolutionBytes:report.evolution.bytes,evolutionGzipBytes:report.evolution.gzipBytes,eggMoves:report.eggMoves.rows,eggMoveGzipBytes:report.eggMoves.gzipBytes,learnsets:report.learnsets.rows,learnsetForms:report.learnsets.forms,learnsetBytes:report.learnsets.bytes}));
