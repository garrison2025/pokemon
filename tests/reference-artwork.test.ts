import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {referenceArtwork} from '../src/lib/reference-artwork.ts';
const coverage=JSON.parse(readFileSync('src/data/maintenance-coverage.json','utf8'));
test('retired reference provider never returns external media for any known or invalid ID',()=>{
 for(const id of [...Array.from({length:coverage.defaultSpecies},(_,i)=>i+1),...Array.from({length:coverage.alternateVarieties},(_,i)=>10001+i),0,-1,NaN,1.5])for(const kind of ['image','shiny','cry'] as const)assert.equal(referenceArtwork(id,kind),undefined);
});
test('runtime has no reference provider import or external artwork CSP exception',()=>{
 assert.doesNotMatch(readFileSync('src/scripts/client.ts','utf8'),/reference-artwork|referenceArtwork/);
 assert.doesNotMatch(readFileSync('public/_headers','utf8'),/PokeAPI\/sprites/i);
});
