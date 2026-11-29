import test from 'node:test';
import assert from 'node:assert/strict';
import {mediaKey,canonicalMediaName} from '../src/lib/local-media.ts';
test('exact local form IDs and bounded raster or audio types only',()=>{
 const ids=new Set([1,25,10001]);assert.deepEqual(mediaKey('1.png','image/png',32,ids),{id:1,kind:'image',key:'1:image'});
 assert.equal(mediaKey('10001-shiny.webp','image/webp',100,ids)?.kind,'shiny');
 assert.equal(mediaKey('25.ogg','audio/ogg',100,ids)?.kind,'cry');
 for(const [name,mime,size] of [['1.svg','image/svg+xml',100],['2.png','image/png',100],['1.png','text/html',100],['1-shiny.mp3','audio/mpeg',100],['1.png','image/png',6000000]] as const)assert.equal(mediaKey(name,mime,size,ids),null);
});

test('batch names use exact source form IDs and explicit shiny directories',()=>{const ids=new Map([['bulbasaur',1],['pikachu-rock-star',10080]]);assert.equal(canonicalMediaName('Bulbasaur.png','pack/normal/Bulbasaur.png',ids),'1.png');assert.equal(canonicalMediaName('1.png','pack/shiny/1.png',ids),'1-shiny.png');assert.equal(canonicalMediaName('pikachu-rock-star-shiny.webp','',ids),'10080-shiny.webp');assert.equal(canonicalMediaName('unknown.png','',ids),null);assert.equal(canonicalMediaName('1.svg','',ids),null);assert.equal(canonicalMediaName('1-shiny.mp3','',ids),null);assert.equal(canonicalMediaName('1.ogg','pack/shiny/1.ogg',ids),null);});
