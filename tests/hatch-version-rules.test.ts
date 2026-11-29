import test from 'node:test';
import assert from 'node:assert/strict';
import {hatchEstimate,hatchGames,hatchBoostSupported} from '../src/lib/finalization.ts';
test('ordinary egg cycle rules for supported games',()=>{
 assert.equal(hatchGames.length,8);
 assert.deepEqual(hatchEstimate(5,'Gen II',false),{cycles:5,minSteps:1025,maxSteps:1280});
 assert.deepEqual(hatchEstimate(5,'Ruby/Sapphire/FireRed/LeafGreen',false),{cycles:6,minSteps:1281,maxSteps:1536});
 assert.deepEqual(hatchEstimate(5,'Emerald',true),{cycles:4,minSteps:769,maxSteps:1024});
 assert.deepEqual(hatchEstimate(5,'Gen IV',false),{cycles:6,minSteps:1276,maxSteps:1530});
 assert.deepEqual(hatchEstimate(5,'Gen V–VI',false),{cycles:5,minSteps:1029,maxSteps:1285});
 assert.deepEqual(hatchEstimate(5,'Gen VII (Alola)',false),{cycles:5,minSteps:1025,maxSteps:1280});
 assert.deepEqual(hatchEstimate(5,'Sword/Shield',true),{cycles:3,minSteps:257,maxSteps:384});
 assert.deepEqual(hatchEstimate(5,'Scarlet/Violet',false),{cycles:6,minSteps:641,maxSteps:768});
});
test('unsupported ability acceleration and invalid counters are rejected',()=>{
 assert.equal(hatchBoostSupported('Gen II'),false);
 assert.equal(hatchBoostSupported('Emerald'),true);
 assert.throws(()=>hatchEstimate(5,'Gen II',true));
 assert.throws(()=>hatchEstimate(5,'Ruby/Sapphire/FireRed/LeafGreen',true));
 assert.throws(()=>hatchEstimate(5,'Scarlet/Violet',true));
 assert.throws(()=>hatchEstimate(0,'Sword/Shield',false));
});
