// Exact, allowlisted count migration for a checksum/pin-validated append-only candidate.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const countFiles=['src/data/catalog.ts','src/lib/evolution-source.ts','src/lib/egg-move-source.ts','scripts/prepare-static-catalog-review.mjs','src/scripts/catalog-ui.ts','src/config/seo-guides.ts','tests/browser-catalog.mjs','tests/static-catalog-browser.mjs','tests/public-candidate-browser.mjs','tests/final-mobile-lab.mjs','scripts/public-assembly.mjs','src/scripts/client.ts','src/pages/credits.astro','scripts/assemble-public-candidate.mjs','scripts/verify-public.mjs'];
export function migrateCounts(text,old,next){
 const pairs=new Map();
 for(const k of ['records','defaultSpecies','alternateVarieties','evolutionRules']){
  for(const fmt of [n=>String(n),n=>n.toLocaleString('en-US')]){const key=fmt(old[k]),value=fmt(next[k]);assert.ok(!pairs.has(key)||pairs.get(key)===value,'Ambiguous count migration');pairs.set(key,value);}
 }
 const keys=[...pairs.keys()].sort((a,b)=>b.length-a.length).map(x=>x.replaceAll(',','[,]'));
 return text.replace(new RegExp('(?<![A-Za-z0-9])(?:'+keys.join('|')+')(?![A-Za-z0-9])','g'),v=>pairs.get(v));
}
export function updateArtwork(text,old,next){
 assert.ok(text.includes('id<='+old.defaultSpecies)&&text.includes('id<='+(10000+old.alternateVarieties)),'Unexpected artwork range');
 return text.replace('id<='+old.defaultSpecies,'id<='+next.defaultSpecies).replace('id<='+(10000+old.alternateVarieties),'id<='+(10000+next.alternateVarieties))
 .replace(/const normalMissing=new Set(?:<number>)?\([^;]+;/,'const normalMissing=new Set<number>('+JSON.stringify(next.normalMissing)+');')
 .replace(/const shinyMissing=new Set(?:<number>)?\([^;]+;/,'const shinyMissing=new Set<number>('+JSON.stringify(next.shinyMissing)+');');
}
export async function updateCoverageFiles(old,next){
 assert.ok(next.records===next.defaultSpecies+next.alternateVarieties&&next.defaultSpecies<10000,'Invalid coverage counts');
 for(const path of countFiles){
  const before=await readFile(path,'utf8');let after=migrateCounts(before,old,next);
  if(path==='scripts/prepare-static-catalog-review.mjs'){
   const needle='assert.deepEqual(missingAbilityIds,'+JSON.stringify(old.missingAbilityIds);
   assert.ok(after.includes(needle),'Missing ability baseline');
   after=after.replace(needle,'assert.deepEqual(missingAbilityIds,'+JSON.stringify(next.missingAbilityIds));
  }
  if(before!==after)await writeFile(path,after);
 }
 const p='src/lib/reference-artwork.ts',before=await readFile(p,'utf8'),after=updateArtwork(before,old,next);if(before!==after)await writeFile(p,after);
}
