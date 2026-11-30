import test from 'node:test';
import assert from 'node:assert/strict';
import {referenceArtwork,artworkPin} from '../src/lib/reference-artwork.ts';
test('all 1025 default species have normal and shiny artwork paths at the pinned revision',()=>{
 for(let i=1;i<=1025;i++){
  assert.equal(referenceArtwork(i,'image'), 'https://raw.githubusercontent.com/PokeAPI/sprites/'+artworkPin+'/sprites/pokemon/other/official-artwork/'+i+'.png');
  assert.match(referenceArtwork(i,'shiny')!,new RegExp('/shiny/'+i+'\\.png$'));
 }
});
test('alternate forms preserve exact identity and known gaps, with no unsupported sound or fallback to other species',()=>{
 let normal=0,shiny=0;
 for(let i=10001;i<=10326;i++){normal+=Number(!!referenceArtwork(i,'image'));shiny+=Number(!!referenceArtwork(i,'shiny'));}
 assert.equal(normal,322);assert.equal(shiny,315);
 assert.equal(referenceArtwork(10264,'image'),undefined);
 assert.equal(referenceArtwork(10206,'shiny'),undefined);
 assert.match(referenceArtwork(10001,'image')!,/10001\.png$/);
 for(const id of [0,1026,10000,10327,-1,1.5,NaN])assert.equal(referenceArtwork(id,'image'),undefined);
 assert.equal(referenceArtwork(25,'cry'),undefined);
});
