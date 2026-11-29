// Optional direct sponsorship, not AdSense. No ad SDK, cookies, beacon or remote artwork.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const eligible=new Set(['G06','G08','G09','G10','G11','G12']);
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
export function staticSponsorConfig(raw,decision){
 if(raw===undefined||raw==='')return null;
 if(!decision?.ready)throw Error('Public release required before sponsorship');
 const c=JSON.parse(raw);
 const valid=(s,n)=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=n&&!/[\x00-\x1f\x7f]/.test(s);
 if(!c||!valid(c.name,60)||!valid(c.text,180)||!valid(c.evidence,500)||/^(test only|pending|unknown|none)$/i.test(c.evidence))throw Error('Real sponsor and reviewed placement evidence required');
 if(!Array.isArray(c.routes)||!c.routes.length||new Set(c.routes).size!==c.routes.length||c.routes.some(id=>!eligible.has(id)||!decision.plan.routes.some(r=>r.id===id&&r.commercialReady)))throw Error('Every sponsor placement must be an approved calculation tool; no games or generators');
 const u=new URL(c.url);
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||!u.hostname.includes('.')||/\.(test|invalid|local|localhost)$/.test(u.hostname)||/^(.*\.)?example\.(com|net|org)$/.test(u.hostname))throw Error('Sponsor must have an actual HTTPS landing page without tracking query parameters');
 return {name:c.name,text:c.text,url:u.href,routes:c.routes.slice()};
}
export function sponsorHtml(c){
 return '<aside data-static-sponsor="true" aria-label="Advertisement" style="margin:24px 0;padding:16px 20px;border:1px solid currentColor;border-radius:12px;max-width:100%;overflow-wrap:anywhere"><small>Advertisement · Direct sponsor</small><p style="margin:8px 0"><strong>'+esc(c.name)+'</strong> — '+esc(c.text)+'</p><a href="'+esc(c.url)+'" rel="sponsored noopener noreferrer" referrerpolicy="no-referrer" target="_blank">Visit sponsor (opens in new tab)</a></aside>';
}
export async function addStaticSponsor(stage,c,decision){
 if(!c)return false;
 assert.equal(decision.ready,true);
 for(const r of decision.plan.routes){
  const file=join(stage,r.url,'index.html');let html=await readFile(file,'utf8');
  assert.doesNotMatch(html,/data-static-sponsor=/);
  html=html.replace('This release does not run advertising or analytics.','This website may display clearly labeled direct sponsorships on selected calculation tools; no advertising scripts or analytics are used.');
  if(c.routes.includes(r.id)){
   assert.ok(r.commercialReady&&eligible.has(r.id));
   const marker='<section class="learn"';
   assert.ok(html.includes(marker));
   html=html.replace(marker,sponsorHtml(c)+marker);
  }
  await writeFile(file,html);
 }
 for(const page of ['privacy','terms']){
  const file=join(stage,page,'index.html');let html=await readFile(file,'utf8');
  if(page==='privacy'){assert.ok(html.includes('This website has no analytics, ads or accounts.'));html=html.replace('This website has no analytics, ads or accounts.','This website has no analytics or accounts. Selected calculation pages contain labeled direct sponsorships. No sponsor scripts, tracking pixels, remote ad images or sponsor cookies are loaded. A sponsor receives a normal navigation request only when you click its link; no referrer is sent. External websites have their own privacy practices.');}
  else html=html.replace('This release runs no ads.','Selected calculation pages may contain labeled direct sponsorships; they do not imply endorsement.');
  await writeFile(file,html);
 }
 const file=join(stage,'build-info.json'),info=JSON.parse(await readFile(file,'utf8'));
 await writeFile(file,JSON.stringify({...info,ads:true,adMode:'static-sponsor',adRoutes:c.routes},null,2)+'\n');
 return true;
}
