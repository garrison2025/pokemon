import test from 'node:test';
import assert from 'node:assert/strict';
import {gen2Relatedness} from '../src/lib/gen2-dv.ts';

test('Generation II relatedness blocks exactly 512 of 65536 complete DV pair inputs',()=>{
 let blocked=0;
 for(let ad=0;ad<16;ad++)for(let as=0;as<16;as++)for(let bd=0;bd<16;bd++)for(let bs=0;bs<16;bs++){
 const got=gen2Relatedness({defense:ad,special:as},{defense:bd,special:bs});
 assert.equal(got,ad===bd&&as%8===bs%8);
 if(got)blocked++;
 }
 assert.equal(blocked,512);
});
test('known Gen II edge cases and invalid DV inputs',()=>{
 assert.equal(gen2Relatedness({defense:10,special:2},{defense:10,special:10}),true);
 assert.equal(gen2Relatedness({defense:10,special:2},{defense:11,special:10}),false);
 assert.equal(gen2Relatedness({defense:10,special:2},{defense:10,special:9}),false);
 for(const v of [-1,16,1.5,NaN,Infinity])assert.throws(()=>gen2Relatedness({defense:v,special:2},{defense:10,special:10}));
});
