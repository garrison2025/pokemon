import test from 'node:test';
import assert from 'node:assert/strict';
import {breeding,atLeastOne,type Input} from '../src/lib/breeding.ts';
const input=():Input=>({a:{ivs:[31,31,31,31,31,31],item:'Destiny Knot',nature:'Jolly'},b:{ivs:[31,31,31,31,31,31],item:'Everstone',nature:'Jolly'},targets:[31,31,31,31,31,31],nature:'Jolly',masuda:false,charm:false,eggs:100});
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-12,a+' != '+b);
test('six perfect IV parents with destiny knot and everstone',()=>{const x=breeding(input());close(x.iv,1/32);close(x.nature,1);close(x.dist.reduce((a,b)=>a+b,0),1);close(x.ivBatch,1-(31/32)**100)});
test('no knot, six perfect IVs requires three random successes',()=>{const x=input();x.a.item='None';close(breeding(x).iv,1/32**3)});
test('power item fixes zero speed even with destiny knot',()=>{const x=input();x.a.ivs[5]=0;x.a.item='Power Speed';x.b.item='Destiny Knot';x.targets=[null,null,null,null,null,0];close(breeding(x).iv,1);x.targets[5]=31;close(breeding(x).iv,0)});
test('two power items select one; different values at same stat',()=>{const x=input();x.a.item=x.b.item='Power Speed';x.a.ivs[5]=0;x.targets=[null,null,null,null,null,0];close(breeding(x).iv,.5)});
test('nature with zero, one and two everstones',()=>{const x=input();x.b.item='None';close(breeding(x).nature,1/25);x.b.item='Everstone';close(breeding(x).nature,1);x.a.item='Everstone';x.a.nature='Adamant';close(breeding(x).nature,.5)});
test('SwSh/SV shiny rolls and stable batch math',()=>{const x=input();close(breeding(x).shiny,1/4096);x.charm=true;assert.equal(breeding(x).rolls,2);x.masuda=true;assert.equal(breeding(x).rolls,8);x.charm=false;assert.equal(breeding(x).rolls,6);close(atLeastOne(0,100),0);close(atLeastOne(1,100),1)});
test('invalid targets and parent inputs rejected',()=>{const x=input();x.targets=[null,null,null,null,null,null];assert.throws(()=>breeding(x));x.targets[0]=32;assert.throws(()=>breeding(x));});

test('historic distinct IV inheritance and Emerald/DPPt overwrite distribution',()=>{
 const x=input();x.a.item='None';x.b.item='None';x.ivGame='Ruby / Sapphire / FRLG';close(breeding(x).iv,1/32**3);
 x.ivGame='Emerald / DPPt';const r=breeding(x);close(r.iv,(4/32**5+52/32**4+64/32**3)/120);close(r.dist.reduce((a,b)=>a+b,0),1);
 x.ivGame='HGSS / Gen V';close(breeding(x).iv,1/32**3);
 x.a.item='Power Speed';x.a.ivs[5]=0;x.targets=[null,null,null,null,null,0];close(breeding(x).iv,1);
 x.ivGame='Emerald / DPPt';assert.throws(()=>breeding(x));x.a.item='Destiny Knot';assert.throws(()=>breeding(x));
});
