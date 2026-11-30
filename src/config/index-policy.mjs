// Owner requested search indexing for the existing non-advertising hosted reference site.
 // This does NOT grant asset rights, enable ads, or approve the separate static-data redistribution build.
import {siteBrand} from './site-brand.mjs';
export const indexPolicy=Object.freeze({enabled:true,origin:siteBrand.confirmedOrigin,branch:'main',reviewDate:'2026-11-30',scope:'search indexing only; existing browser-local data mode; no advertising'});
export const supportPaths=Object.freeze(['/about/','/contact/','/credits/','/privacy/','/terms/']);
export function cloudflareIndexBuild(env={}){return indexPolicy.enabled&&env.CF_PAGES==='1'&&env.CF_PAGES_BRANCH===indexPolicy.branch;}
