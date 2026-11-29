import test from 'node:test';
import assert from 'node:assert/strict';
import {adsenseVerificationConfig} from '../scripts/adsense-verification.mjs';
test('AdSense verification requires a real-format publisher ID and injects no executable code',()=>{
 assert.equal(adsenseVerificationConfig({}),null);
 assert.equal(adsenseVerificationConfig({ADSENSE_PUBLISHER_ID:''}),null);
 for(const id of ['ca-pub-1234567890123456','pub-0000000000000000','pub-123','pub-1234567890123456\n','"><script>'])assert.throws(()=>adsenseVerificationConfig({ADSENSE_PUBLISHER_ID:id}));
 const v=adsenseVerificationConfig({ADSENSE_PUBLISHER_ID:'pub-1234567890123456'})!;
 assert.equal(v.meta,'<meta name="google-adsense-account" content="ca-pub-1234567890123456">');
 assert.equal(v.adsTxt,'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
 assert.doesNotMatch(v.meta,/<script|src=/);
});
