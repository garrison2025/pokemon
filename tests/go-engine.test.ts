import test from 'node:test';
import assert from 'node:assert/strict';
import {cpmValues,goCP,solveGo} from '../src/lib/go-engine.ts';
const before=[118,111,128] as const,after=[151,143,155] as const,iv=[15,15,15] as const;
test('GO CPM covers 101 increasing half levels',()=>{assert.equal(cpmValues.length,101);assert.ok(cpmValues.every((x,i)=>i===0||x>cpmValues[i-1]));assert.ok(Math.abs(cpmValues[38]-.5974)<.000001);assert.ok(Math.abs(cpmValues[98]-.8403)<.000001)});
test('known GO evolution calculation and range include exact answer',()=>{const m=cpmValues[38],cp=goCP(before,iv,m),next=goCP(after,iv,m);const exact=solveGo({before,after,currentCP:cp,hp:null,level:20,ivs:iv});assert.equal(exact?.count,1);assert.equal(exact?.min,next);const range=solveGo({before,after,currentCP:cp,hp:null,level:null,ivs:[null,null,null]});assert.ok(range&&range.min<=next&&range.max>=next);assert.ok(range.count>=1);assert.equal(solveGo({before,after,currentCP:cp+1,hp:null,level:20,ivs:iv}),null)});
test('invalid or insufficient GO constraints are rejected',()=>{assert.throws(()=>solveGo({before,after,currentCP:null,hp:null,level:null,ivs:[null,null,null]}));assert.throws(()=>solveGo({before,after,currentCP:100,hp:null,level:20.2,ivs:iv}));assert.throws(()=>solveGo({before,after,currentCP:100,hp:null,level:20,ivs:[16,0,0]}))});
