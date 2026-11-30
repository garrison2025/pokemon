import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {referenceArtwork,artworkPin} from '../src/lib/reference-artwork.ts';
const coverage=JSON.parse(readFileSync('src/data/maintenance-coverage.json','utf8'));
test('all default species have normal and shiny artwork paths at pinned revision',()=>{
 for(let i=1;i<=coverage.defaultSpecies;i++){
  assert.equal(referenceArtwork(i,'image'),'https://raw.githubusercontent.com/PokeAPI/sprites/'+artworkPin+'/sprites/pokemon/other/official-artwork/'+i+'.png');
  assert.match(referenceArtwork(i,'shiny')!,new RegExp('/shiny/'+i+'\\.png$'));
 }
});
test('alternate forms preserve exact identity and audited gaps',()=>{
 for(let i=10001;i<=10000+coverage.alternateVarieties;i++){
  assert.equal(!!referenceArtwork(i,'image'),!coverage.normalMissing.includes(i));
  assert.equal(!!referenceArtwork(i,'shiny'),!coverage.shinyMissing.includes(i));
  if(referenceArtwork(i,'image'))assert.ok(referenceArtwork(i,'image')!.endsWith('/'+i+'.png'));
 }
 for(const id of [0,coverage.defaultSpecies+1,10000,10001+coverage.alternateVarieties,-1,1.5,NaN])assert.equal(referenceArtwork(id,'image'),undefined);
 assert.equal(referenceArtwork(25,'cry'),undefined);
});
