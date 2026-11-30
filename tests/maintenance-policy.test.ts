import test from 'node:test';
import assert from 'node:assert/strict';
import {changedEntries,sameCoverage,replacePins,compatibleCatalog,previewOnly,additionsOnly,coverageFrom,projectApiForm,compareApiForm,auditApiFormChanges} from '../scripts/semimonthly-maintenance.mjs';
test('compare relevant upstream blobs only; coverage changes block',()=>{const a=new Map([['1',{sha:'a'}],['2',{sha:'b'}]]),b=new Map([['1',{sha:'c'}],['2',{sha:'b'}],['3',{sha:'d'}]]);assert.deepEqual(changedEntries(a,b,['1','2']),['1']);assert.equal(sameCoverage(a,b,['1','2','3']),false);});
test('pins and cache prefixes update together',()=>{const old='a'.repeat(40),next='b'.repeat(40);assert.equal(replacePins(old+' '+old.slice(0,12),[{old,next}]),next+' '+next.slice(0,12));assert.throws(()=>replacePins('x',[{old:'x',next}]));});
test('same identity edits and supported additions pass; deletion, new generations and license changes block',()=>{const r={id:1,speciesId:1,identifier:'bulbasaur',isDefault:true,generation:1,stats:[45]};const a={license:'same',records:[r]};assert.deepEqual(compatibleCatalog(a,{...a,records:[{...r,stats:[46]}]}),[1]);assert.deepEqual(compatibleCatalog(a,{...a,records:[r,{...r,id:10001,isDefault:false,types:['Grass'],stats:[45,49,49,65,65,45]}]}),[10001]);assert.throws(()=>compatibleCatalog(a,{...a,records:[]}));assert.throws(()=>compatibleCatalog(a,{...a,records:[r,{...r,id:2,generation:10}]}));assert.throws(()=>compatibleCatalog(a,{...a,records:[{...r,generation:10}]}));assert.throws(()=>compatibleCatalog(a,{...a,license:'changed'}));});
test('formal rights and indexing decisions are never silently bypassed',()=>{const m={approval:'pending',productionOrigin:null,routes:Array.from({length:13},()=>({publicApproval:false,commercialApproval:false,indexing:false}))},r=['species','sprites'].map(asset_id=>({asset_id,allowed_public:'false',allowed_commercial:'false',status:'pending'}));assert.equal(previewOnly(m,r),true);assert.equal(previewOnly({...m,productionOrigin:'https://critterslate.com'},r),true);assert.equal(previewOnly({...m,productionOrigin:'https://example.com'},r),false);assert.equal(previewOnly({...m,productionOrigin:'https://critterslate.com',approval:'approved'},r),false);assert.equal(previewOnly(m,[{...r[0],allowed_public:'true'},r[1]]),false);});

test('append-only API coverage accepts additions but rejects removals',()=>{assert.ok(additionsOnly(new Map([['1',{}]]),new Map([['1',{}],['2',{}]]),['1','2']));assert.equal(additionsOnly(new Map([['1',{}]]),new Map(),['1']),false);});

const form=(level=5)=>({id:1,name:'bulbasaur',sprites:{front_default:'old'},moves:[{move:{name:'tackle'},version_group_details:[{version_group:{name:'scarlet-violet'},move_learn_method:{name:'level-up'},level_learned_at:level}]}]});
test('unused sprites and nonfunctional ordering changes do not count as learnset changes',()=>{
 const a=form(),b={...form(),sprites:{front_default:'new'}};
 assert.equal(compareApiForm(a,b,'1'),'unchanged');
 assert.deepEqual(projectApiForm(a,'1'),projectApiForm(b,'1'));
 assert.equal(compareApiForm(a,form(6),'1'),'changed');
 assert.equal(compareApiForm(null,a,'1'),'added');
 assert.throws(()=>compareApiForm(a,{...b,name:'other'},'1'));
 assert.throws(()=>projectApiForm(form(101),'1'));
 assert.throws(()=>projectApiForm({...a,id:2},'1'));
});
test('large raw diff is exhaustively classified while oversized work fails closed',async()=>{
 const ids=Array.from({length:120},(_,i)=>String(i+1));
 let reads=0;const result=await auditApiFormChanges(ids,()=>true,async(id,side)=>{
  reads++;return {...form(side==='next'&&id==='2'?6:5),id:Number(id),sprites:{side}};
 });
 assert.equal(reads,240);assert.deepEqual(result.semantic,['2']);assert.equal(result.unchanged.length,119);
 await assert.rejects(auditApiFormChanges(Array.from({length:513},(_,i)=>String(i+1)),()=>true,async()=>form()),/audit budget/);
});
