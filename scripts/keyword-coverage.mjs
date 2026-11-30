// Source ledger is immutable. This is a feature/intent scope review, not a live US SERP or rank report.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const ledger=JSON.parse(await readFile('docs/keyword-ledger-v15.json','utf8'));
const original=JSON.parse(await readFile('docs/keyword-source-metrics-v50.json','utf8'));
assert.equal(original.rows.length,264);assert.deepEqual(original.rows.map(r=>[r.index,r.keyword,r.id,r.url,r.sourceDecision]),ledger.rows.map(r=>[r.index,r.keyword,r.id,r.url,r.sourceDecision]));assert.equal(original.rows.reduce((n,r)=>n+r.usMonthlySearchVolume,0),519200);
assert.equal(ledger.rows.length,264);
assert.equal(new Set(ledger.rows.map(r=>r.keyword.trim().toLowerCase())).size,264);
const evidence={
 G01:{anchors:['id="tool-form"','id="count"','id="generation"','id="shinyMode"','id="originRegion"'],feature:'Draw one or a team of up to six; filters, simulated sex/nature/ability/shiny, lock/reroll, seeded results, shared weaknesses and same-type offensive coverage; real species use the automatically loaded catalog on both confirmed hosts, with demo opt-out.'},
 G02:{anchors:['id="rankMode"','id="top"'],feature:'Personal shortlist and pairwise rank, bounded quick preference test, independent manual generation/type favorites grid, ties, per-type summary and CSV; not a personality quiz.'},
 G03:{anchors:['id="theme"','id="min"','id="max"','id="nicknameType"'],feature:'Original theme/type-inspired nickname ideas and local favorites; not a species or character creator.'},
 G04:{anchors:['id="wheelSource"','id="mode"','id="pool"'],feature:'Custom/catalog species wheel, remove/undo and an original six-stage adventure with recruit/explore/rest; not a clone.'},
 G05:{anchors:['id="difficulty"','id="mode"'],feature:'Text clue quiz; optional locally provided/reviewed picture, silhouette and sound modes only when matching media exist. No default official assets.'},
 G06:{anchors:['id="rules"','id="view"','id="team"'],feature:'Type factors, historical charts, modern special attack and ability scenarios, single/dual-type offensive coverage and type-only team coverage; not full damage/moveset simulation.'},
 G07:{anchors:['id="typeMode"','id="pool"','id="count"'],feature:'One or two distinct random types, or an animated one-type spinner.'},
 G08:{anchors:['id="breed-iv-game"','id="historical-breed-form"','id="nature-rule-form"','id="breedingGen"'],feature:'Breeding compatibility, offspring and historic IV, nature, shiny, Hidden Ability and hatch references; not complete game-specific roster/guide.'},
 G09:{anchors:['id="search"','id="up"','id="down"'],feature:'All 25 natures with boosted/reduced stat filters.'},
 G10:{anchors:['id="ivRule"','id="ivEVMode"','id="observations"','id="six-iv-form"'],feature:'Main-series IV inversion, fixed/separate EV observations and six-stat joint nature/EV/characteristic constraints; not a GO IV appraisal.'},
 G11:{anchors:['id="creatures"','id="tool-form"'],feature:'Compare two to six species/varieties using base stats, type factors, exact-form versioned learnsets and egg moves; not battle prediction.'},
 G12:{anchors:['id="tool-form"','id="current"'],feature:'GO evolution CP range and combination median from opt-in community source or manual stats; freshness and availability limitations.'},
 G13:{anchors:['id="mode"','id="tool-form"'],feature:'Daily UTC text-clue challenge and continuous unlimited practice; not letter-grid Wordle.'}
};
const paths=new Map();
for(const row of ledger.rows){assert.ok(evidence[row.id],'Unknown tool ID');assert.ok(!paths.has(row.id)||paths.get(row.id)===row.url,'Inconsistent route');paths.set(row.id,row.url);}
assert.equal(paths.size,13);
for(const [id,url] of paths){const html=await readFile(join('dist',url.replace(/^\//,''),'index.html'),'utf8');for(const marker of evidence[id].anchors)assert.ok(html.includes(marker),id+' missing '+marker);}
function scope(row){
 const k=row.keyword.toLowerCase().replace(/é/g,'e');
 if(row.id==='G05')return ['hold-text-only','Image/silhouette/cry intent not established by text mode.'];
 if(row.id==='G13')return ['hold-game-intent','Original daily clue format differs from letter-grid games and branded intent.'];
 if(row.id==='G10')return ['hold-main-series-go-intent','Main-series stat inversion is not a GO appraisal calculator.'];
 if(row.sourceDecision.startsWith('条件观察'))return ['hold-conditional',row.id==='G04'?'Original adventure is not competitor roulette parity.':'Historical references are not an exhaustive game-specific guide.'];
 if(row.sourceDecision.startsWith('观察'))return ['observe-source-decision','Keep original KD/intent observation; no promotion.'];
 if(row.sourceDecision.startsWith('条件目标'))return ['conditional-feature-present',row.id==='G06'?'Type-only coverage; not full battle simulation.':'GO dataset and formula validation remain release conditions.'];
 if(row.id==='G01'&&/shiny/.test(k))return ['partial-intent','Shiny flag is a simulation, not a shiny sprite or encounter.'];
 if(row.id==='G01'&&['pokemon random team builder','random pokemon team builder'].includes(k))return ['candidate-feature-fit','Random roster plus shared weaknesses and same-type offensive coverage fits casual random team-builder tasks; not competitive moveset or legality analysis. US SERP pending.'];
 if(row.id==='G02'&&['favorite pokemon test','favourite pokemon test'].includes(k))return ['candidate-feature-fit','Preference-based comparison test with quick sample or full ranking; not a personality test. US SERP pending.'];
 if(row.id==='G01'&&/maker|team builder/.test(k))return ['partial-intent','Random team selection, not creature design or competitive team optimization.'];
 if(row.id==='G02'&&/quiz|test|ultimate/.test(k))return ['partial-intent','Personal preference ranking plus a generation/type grid; not personality matching or guaranteed parity with a named competitor.'];
 if(row.id==='G06'&&['type calculator','type calc','calc type'].includes(k))return ['partial-intent','Generic query may not refer to Pokémon.'];
 if(row.id==='G04'&&k==='pokewheel')return ['partial-intent','Potential navigational/brand intent; do not imply affiliation.'];
 return ['candidate-feature-fit','Feature scope fits the mapped task; publication rights and search intent still require review.'];
}
const rows=ledger.rows.map(row=>{const [status,limitation]=scope(row);return {...row,sourceMetrics:original.rows[row.index],featureScope:status,featureEvidence:evidence[row.id].feature,limitation,liveUSRankVerified:false,indexingApproved:false};});
const counts=rows.reduce((m,row)=>(m[row.featureScope]=(m[row.featureScope]??0)+1,m),{});
await mkdir('qa-output',{recursive:true});
await writeFile('qa-output/keyword-coverage.json',JSON.stringify({total:rows.length,counts,sourceDecisionCounts:ledger.counts,note:'Static implementation scope + built markup anchors only; no automated semantic equivalence, US SERP/rank or commercial rights certification.',rows},null,2)+'\n');
console.log(JSON.stringify({total:rows.length,counts,routeCount:paths.size}));
