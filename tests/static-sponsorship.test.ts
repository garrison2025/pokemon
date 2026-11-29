import test from 'node:test';
import assert from 'node:assert/strict';
import {staticSponsorConfig,sponsorHtml} from '../scripts/static-sponsorship.mjs';
const decision={ready:true,plan:{routes:[{id:'G06',commercialReady:true},{id:'G08',commercialReady:false},{id:'G05',commercialReady:true}]}};
const fixture={name:'<Test>',text:'Text & no tracking',url:'https://www.iana.org/domains/reserved',routes:['G06'],evidence:'Synthetic QA fixture only'};
test('static sponsorship defaults off and is limited to approved calculators',()=>{
 assert.equal(staticSponsorConfig(undefined,decision),null);
 for(const change of [{routes:['G08']},{routes:['G05']},{routes:['G06','G06']},{url:'https://example.test'},{url:'https://www.iana.org/?utm_source=test'},{url:'javascript:alert(1)'},{evidence:'pending'},{name:''}])assert.throws(()=>staticSponsorConfig(JSON.stringify({...fixture,...change}),decision));
 assert.throws(()=>staticSponsorConfig(JSON.stringify(fixture),{...decision,ready:false}));
 const config=staticSponsorConfig(JSON.stringify(fixture),decision)!;
 const html=sponsorHtml(config);
 assert.match(html,/&lt;Test&gt;/);assert.match(html,/Text &amp; no tracking/);
 assert.match(html,/rel="sponsored noopener noreferrer"/);
 assert.match(html,/referrerpolicy="no-referrer"/);
 assert.doesNotMatch(html,/<script|<iframe|<img|<Test>/);
});
