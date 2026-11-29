import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeEggMoves,validEggSnapshot,eggMovesFor} from '../src/lib/egg-move-source.ts';
test('only version-specific egg method rows, exact form, unique records and English names',()=>{
 const csv='pokemon_id,version_group_id,move_id,pokemon_move_method_id,level,order\n1,1,2,2,0,\n1,1,2,2,0,\n1,2,3,2,0,\n1,1,3,1,1,\n2,1,2,2,0,\n';
 const result=normalizeEggMoves(csv,[{id:'1',identifier:'old'},{id:'2',identifier:'new'}],[{id:'2',identifier:'alpha'},{id:'3',identifier:'beta'}],[{move_id:'2',local_language_id:'9',name:'Alpha'}],new Set([1,2]));
 assert.ok(validEggSnapshot(result));assert.deepEqual(eggMovesFor(result,1),{old:['Alpha'],new:['beta']});assert.deepEqual(eggMovesFor(result,2),{old:['Alpha']});assert.deepEqual(eggMovesFor(result,3),{});
 assert.equal(validEggSnapshot({...result,rows:[...result.rows,result.rows[0]]}),false);
});
