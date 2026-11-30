// Optional operator-supplied, reviewed static media. Never download third-party files.
import {readFile,writeFile,mkdir,lstat} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {csv} from '../src/data/catalog-source.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const kinds={image:'sprites',shiny:'sprites',cry:'cries'};
const assertDisclosure=(html,text)=>{if(!html.includes(text))throw Error('Expected media disclosure missing: '+text);};
function approved(rights,asset,day){
 const r=rights.find(x=>x.asset_id===asset);
 return r&&r.status==='approved'&&r.allowed_public==='true'&&r.allowed_commercial==='true'&&(asset!=='sprites'||r.allowed_transform==='true')&&(!r.expires_at||/^\d{4}-\d{2}-\d{2}$/.test(r.expires_at)&&r.expires_at>=day)&&['evidence_ref','license_or_basis','reviewer','territories'].every(k=>typeof r[k]==='string'&&r[k].trim()&&!/^(pending|unknown|none|not approved)$/i.test(r[k].trim()));
}
function validMagic(bytes,ext){
 if(ext==='png')return bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 if(ext==='webp')return bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
 if(ext==='jpg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 if(ext==='ogg')return bytes.toString('ascii',0,4)==='OggS';
 if(ext==='wav')return bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WAVE';
 return false;
}
export async function addApprovedMedia({stage,packDir,rights,decision,day=new Date().toISOString().slice(0,10)}){
 if(!packDir)return null;
 if(!decision.ready)throw Error('Public release approval required before media assembly');
 const root=resolve(packDir),manifestFile=join(root,'manifest.json');
 if(!(await lstat(manifestFile)).isFile())throw Error('Media manifest must be a regular file');
 const manifest=JSON.parse(await readFile(manifestFile,'utf8'));
 if(manifest.schema!==1||!Array.isArray(manifest.files)||!manifest.files.length||manifest.files.length>4053||typeof manifest.evidence!=='string'||!manifest.evidence.trim())throw Error('Invalid media manifest');
 const used=new Set(manifest.files.map(x=>kinds[x.kind]));
 if(used.has(undefined)||[...used].some(asset=>!approved(rights,asset,day)))throw Error('Public, commercial and applicable transformation rights must be recorded for all supplied media');
 const provenance=JSON.parse(await readFile(join(stage,'data/provenance.json'),'utf8'));
 const catalog=JSON.parse(await readFile(join(stage,provenance.catalog.url),'utf8')),ids=new Set(catalog.records.map(c=>c.id));
 const rows=[],seen=new Set();let total=0;
 await mkdir(join(stage,'media'),{recursive:true});
 for(const entry of manifest.files){
  const {id,kind,file,sha256}=entry;
  if(!ids.has(id)||!Object.hasOwn(kinds,kind)||typeof file!=='string'||!/^([1-9]\d{0,5})(-shiny)?\.(png|jpg|webp|ogg|wav)$/.test(file)||!/^[a-f0-9]{64}$/.test(sha256))throw Error('Invalid media file descriptor');
  const ext=file.split('.').at(-1);
  if(file!==id+(kind==='shiny'?'-shiny':'')+'.'+ext||(kind==='cry')!==['ogg','wav'].includes(ext))throw Error('Media filename must match exact form ID and kind');
  const key=id+':'+kind;if(seen.has(key))throw Error('Duplicate media slot '+key);seen.add(key);
  const source=join(root,file),stat=await lstat(source);if(!stat.isFile()||stat.size<12||stat.size>5*1024*1024)throw Error('Invalid media file size or type');
  total+=stat.size;if(total>100*1024*1024)throw Error('Media pack exceeds 100 MB');
  const bytes=await readFile(source);if(sha(bytes)!==sha256||!validMagic(bytes,ext))throw Error('Media checksum or signature mismatch: '+file);
  const url='/media/'+sha256+'.'+ext;await writeFile(join(stage,url),bytes);rows.push({id,kind,url});
 }
 rows.sort((a,b)=>a.id-b.id||a.kind.localeCompare(b.kind));
 const payload=JSON.stringify({schema:1,rows}),hash=sha(payload),url='/data/media-index-'+hash+'.json';await writeFile(join(stage,url),payload);
 for(const route of decision.plan.routes.filter(r=>['G01','G02','G04','G05','G11'].includes(r.id))){
  const path=join(stage,route.url,'index.html'),html=await readFile(path,'utf8');
  await writeFile(path,html.replace('</head>','<meta name="atlas-default-media" content="'+url+'"></head>').replaceAll('no official artwork','optional reviewed character media').replaceAll('No official artwork, sounds or descriptions are included.','A separately reviewed media pack may be included; see Credits. No official descriptions are included.').replaceAll('No official artwork, cries or endorsement is claimed.','Optional separately reviewed media may be displayed; no endorsement is claimed.'));
 }
 const headersPath=join(stage,'_headers'),headers=await readFile(headersPath,'utf8');
 await writeFile(headersPath,headers.replace('media-src blob:;',"media-src 'self' blob:;")+'\n/media/*\n  Cache-Control: public, max-age=31536000, immutable\n  X-Robots-Tag: noindex, nofollow\n/data/media-index-*\n  Cache-Control: public, max-age=31536000, immutable\n  X-Robots-Tag: noindex, nofollow\n');
 const counts=Object.fromEntries(Object.keys(kinds).map(k=>[k,rows.filter(x=>x.kind===k).length]));
 provenance.scope='Normalized game-rule reference fields; separately reviewed optional media pack; no claim of trademark license.';provenance.media={url,sha256:hash,counts,bytes:total,evidence:manifest.evidence};await writeFile(join(stage,'data/provenance.json'),JSON.stringify(provenance,null,2)+'\n');
 const credits=join(stage,'credits/index.html');let creditHtml=await readFile(credits,'utf8');assertDisclosure(creditHtml,'No official media pack is supplied or hosted.');creditHtml=creditHtml.replace('No official Pokémon artwork, silhouettes, cries, logos or Pokédex descriptions are included.','The optional media pack contains only the recorded, separately reviewed files; no official logos or Pokédex descriptions are supplied.').replace('No official media pack is supplied or hosted.','This release includes a separately reviewed media pack; see dataset provenance for its recorded source basis.');await writeFile(credits,creditHtml);
 const privacy=join(stage,'privacy/index.html');let privacyHtml=await readFile(privacy,'utf8');const disclosure='Optional local media files are never uploaded.';assertDisclosure(privacyHtml,disclosure);privacyHtml=privacyHtml.replace(disclosure,'Optional site-hosted character media and its versioned index are loaded from this website on supported tools. The hosting provider may process those requests. '+disclosure);await writeFile(privacy,privacyHtml);
 const info=join(stage,'build-info.json'),build=JSON.parse(await readFile(info,'utf8'));build.mediaSha256=hash;await writeFile(info,JSON.stringify(build,null,2)+'\n');
 return provenance.media;
}
export async function configuredApprovedMedia(stage,decision,env=process.env){
 if(!env.APPROVED_MEDIA_PACK_DIR)return null;
 const rights=csv(await readFile('docs/ASSET_RIGHTS_REGISTER.csv','utf8'));
 const manifest=JSON.parse(await readFile(join(resolve(env.APPROVED_MEDIA_PACK_DIR),'manifest.json'),'utf8'));if(typeof manifest.evidence!=='string'||/test only|synthetic qa|pending|not approved/i.test(manifest.evidence))throw Error('Actual media evidence required; no test or placeholder evidence.');
 return addApprovedMedia({stage,packDir:env.APPROVED_MEDIA_PACK_DIR,rights,decision});
}
