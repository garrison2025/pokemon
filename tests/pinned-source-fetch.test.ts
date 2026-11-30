import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fetchPinnedSource} from '../src/data/pinned-source-fetch.mjs';
const url='https://raw.githubusercontent.com/PokeAPI/pokeapi/abc/LICENSE.md';
test('retry one transient HTTP failure with unchanged URL and privacy options',async()=>{
 const calls:unknown[]=[];let attempts=0;
 const response=await fetchPinnedSource(url,{fetcher:async(u:unknown,options:unknown)=>{calls.push([u,options]);return new Response('',{status:++attempts===1?503:200});},delay:async()=>{}});
 assert.equal(response.status,200);assert.equal(calls.length,2);for(const call of calls){const [u,o]=call as [string,RequestInit];assert.equal(u,url);assert.equal(o.credentials,'omit');assert.equal(o.referrerPolicy,'no-referrer');assert.equal(o.cache,'force-cache');}
});
test('no retry for missing immutable source; one retry maximum on network error',async()=>{
 let calls=0;const response=await fetchPinnedSource(url,{fetcher:async()=>{calls++;return new Response('',{status:404});},delay:async()=>{}});
 assert.equal(response.status,404);assert.equal(calls,1);calls=0;
 await assert.rejects(fetchPinnedSource(url,{fetcher:async()=>{calls++;throw Error('network');},delay:async()=>{}}),/network/);assert.equal(calls,2);
});
