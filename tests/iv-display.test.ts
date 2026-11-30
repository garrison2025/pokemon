import test from 'node:test';
import assert from 'node:assert/strict';
import {formatIVCandidates} from '../src/lib/core-finish.ts';
test('IV summary never implies excluded values are possible',()=>{for(const [values,want] of [[[],'None'],[[10],'10'],[[10,31],'10 or 31'],[[10,11,12],'10–12'],[[0,1,4,7,8],'0–1, 4, or 7–8'],[[31,10,10],'10 or 31']] as [number[],string][])assert.equal(formatIVCandidates(values),want);});
