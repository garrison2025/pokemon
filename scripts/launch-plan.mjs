// Pure release planning helpers. Never modifies dist, grants rights or enables ads.
import {isIP} from 'node:net';
export function customOrigin(input){
 const u=new URL(input);
 const host=u.hostname;
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||!host.includes('.')||host==='pages.dev'||host.endsWith('.pages.dev')||isIP(host)||host.endsWith('.')||host.endsWith('.localhost')||host.endsWith('.local'))throw Error('Provide a confirmed custom HTTPS origin only (not pages.dev, an IP or a path).');
 return u.origin;
}
const evidence=x=>typeof x==='string'&&x.trim().length>0&&!['pending','not approved','unknown','none'].includes(x.trim().toLowerCase());
function reviewedAsset(asset,day){
 if(!asset||asset.status!=='approved'||asset.allowed_public!=='true'||!evidence(asset.evidence_ref)||!evidence(asset.reviewer)||!evidence(asset.license_or_basis)||!evidence(asset.territories))return false;
 if(asset.expires_at&&(!/^\d{4}-\d{2}-\d{2}$/.test(asset.expires_at)||asset.expires_at<day))return false;
 return true;
}
export function launchPlan({origin,manifest,ledger,rights,day}){
 const paths=[...new Set(ledger.rows.map(r=>r.url))];
 if(paths.length!==13||paths.some(p=>!/^\/(?:[a-z0-9-]+\/)?$/.test(p)))throw Error('Unexpected route list');
 const assets=new Map(rights.map(r=>[r.asset_id,r]));
 if(assets.size!==rights.length)throw Error('Duplicate asset ID');
 if(manifest.routes.length!==13||new Set(manifest.routes.map(r=>r.id)).size!==13||new Set(manifest.routes.map(r=>r.url)).size!==13||manifest.routes.some(r=>!ledger.rows.some(k=>k.id===r.id&&k.url===r.url)||!r.assets.length||r.assets.some(a=>!assets.has(a))))throw Error('Invalid release manifest');
 const canonical=Object.fromEntries(paths.map(p=>[p,new URL(p,origin).href]));
 const global=[];
 if(manifest.productionOrigin!==origin)global.push('Production origin is not confirmed in the release manifest.');
 if(manifest.approval!=='approved')global.push('Public release decision remains pending.');
 const routes=manifest.routes.map(r=>{
  const blockers=[...global];
  if(r.publicApproval!==true||!evidence(r.approvalEvidence))blockers.push('Public route approval evidence missing.');
  const missingAssets=r.assets.filter(a=>!reviewedAsset(assets.get(a),day));
  if(missingAssets.length)blockers.push('Unapproved, expired or incomplete required assets: '+missingAssets.join(', '));
  const publicReady=blockers.length===0;
  if(r.indexing!==true)blockers.push('Indexing not approved.');
  return {id:r.id,url:r.url,canonical:canonical[r.url],publicReady,indexReady:blockers.length===0,blockers,commercialReady:publicReady&&r.commercialApproval===true&&r.assets.every(a=>assets.get(a).allowed_commercial==='true')};
 });
 // This static site's navigation exposes all 13 tools. Do not propose a partial
 // release of unapproved pages until route visibility is separately implemented.
 const allPublicReady=routes.every(r=>r.publicReady);
 const indexable=allPublicReady?routes.filter(r=>r.indexReady).map(r=>r.canonical):[];
 return {origin,canonical,global,allPublicReady,indexable,routes,adsEnabled:false,deployable:false};
}
export function draftMetadata(plan){
 const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+plan.indexable.map(u=>'  <url><loc>'+u+'</loc></url>').join('\n')+'\n</urlset>\n';
 const robots=plan.indexable.length?'User-agent: *\nDisallow:\nSitemap: '+plan.origin+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n';
 return {xml,robots};
}
