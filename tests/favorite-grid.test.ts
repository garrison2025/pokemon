import test from 'node:test';
import assert from 'node:assert/strict';
import {cellKey,gridCandidates,readGrid,gridCSV} from '../src/lib/favorite-grid.ts';
const pool=[{id:1,name:'Zeta',generation:1,types:['Fire','Flying'],isDefault:true},{id:2,name:'Alpha',generation:1,types:['Fire'],isDefault:true},{id:3,name:'Alt',generation:1,types:['Fire'],isDefault:false},{id:4,name:'Later',generation:2,types:['Fire'],isDefault:true},{id:5,name:'Example',generation:1,types:['Water']}];
test('grid uses default species, exact debut generation, type and stable name order',()=>{
 assert.deepEqual(gridCandidates(pool,1,'Fire').map(c=>c.id),[2,1]);
 assert.deepEqual(gridCandidates(pool,1,'Flying').map(c=>c.id),[1]);
 assert.deepEqual(gridCandidates(pool,1,'Water').map(c=>c.id),[5]);
 assert.deepEqual(gridCandidates(pool,0,'Fire'),[]);
 assert.deepEqual(gridCandidates(pool,1.5,'Fire'),[]);
 assert.deepEqual(gridCandidates(pool,1,'Missing'),[]);
 assert.deepEqual(gridCandidates(pool,2,'Ghost'),[]);
});
test('saved grid removes invalid, alternate form and out-of-cell IDs',()=>{
 const raw={'1:Fire':2,'1:Flying':1,'2:Fire':1,'1:Ghost':1,'1:Water':3,'9:Fire':4,'bad':1,'2:Water':'4'};
 assert.deepEqual(readGrid(raw,pool),{'1:Fire':2,'1:Flying':1});
 assert.deepEqual(readGrid(null,pool),{});
 assert.deepEqual(readGrid([],pool),{});
 assert.equal(cellKey(2,'Fire'),'2:Fire');
 const output=gridCSV(raw,pool);
 assert.equal(output.split('\n').length,3);
 assert.match(output,/1,Fire,"Alpha",2/);
 assert.match(output,/1,Flying,"Zeta",1/);
 assert.doesNotMatch(output,/Later|Alt/);
});
