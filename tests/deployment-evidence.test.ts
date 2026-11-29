import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('../scripts/deployment-evidence.mjs',import.meta.url));
test('deployment stamp records only the known preview commit and flags',()=>{
 const cwd=mkdtempSync(join(tmpdir(),'pokemon-build-'));
 try{
  mkdirSync(join(cwd,'dist'));
  const sha='a'.repeat(40);
  const result=spawnSync(process.execPath,[script,'stamp'],{cwd,env:{...process.env,CF_PAGES_COMMIT_SHA:sha,GITHUB_SHA:'b'.repeat(40)},encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(JSON.parse(readFileSync(join(cwd,'dist/build-info.json'),'utf8')),{schema:1,commit:sha,profile:'private-preview',routeCount:13,indexing:false,ads:false});
  assert.equal(existsSync(join(cwd,'dist/sitemap.xml')),false);
 }finally{rmSync(cwd,{recursive:true,force:true});}
});
test('deployment stamp rejects malformed commit and verifier rejects invalid origin',()=>{
 const cwd=mkdtempSync(join(tmpdir(),'pokemon-build-'));
 try{
  mkdirSync(join(cwd,'dist'));
  const result=spawnSync(process.execPath,[script,'stamp'],{cwd,env:{...process.env,CF_PAGES_COMMIT_SHA:'invalid'},encoding:'utf8'});
  assert.notEqual(result.status,0);
  assert.equal(existsSync(join(cwd,'dist/build-info.json')),false);
  const check=spawnSync(process.execPath,[script,'verify','http://example.test','a'.repeat(40)],{cwd,encoding:'utf8'});
  assert.notEqual(check.status,0);
 }finally{rmSync(cwd,{recursive:true,force:true});}
});
