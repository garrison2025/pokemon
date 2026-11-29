// Generate approval-aware metadata drafts only. Never writes to dist or changes gates.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {csv} from '../src/data/catalog-source.mjs';
import {customOrigin,launchPlan,draftMetadata} from './launch-plan.mjs';
const input=process.argv[2];if(!input)throw Error('Usage: npm run release:plan -- https://your-confirmed-domain');
const origin=customOrigin(input);
const ledger=JSON.parse(await readFile('docs/keyword-ledger-v15.json','utf8'));
const manifest=JSON.parse(await readFile('docs/route-release-manifest.json','utf8'));
const rights=csv(await readFile('docs/ASSET_RIGHTS_REGISTER.csv','utf8'));
const plan=launchPlan({origin,manifest,ledger,rights,day:new Date().toISOString().slice(0,10)});
const {xml,robots}=draftMetadata(plan);
const dir='qa-output/release-plan';await mkdir(dir,{recursive:true});
await writeFile(dir+'/canonical.json',JSON.stringify(plan.canonical,null,2)+'\n');
await writeFile(dir+'/sitemap.xml',xml);
await writeFile(dir+'/robots.txt',robots);
await writeFile(dir+'/approval-report.json',JSON.stringify(plan,null,2)+'\n');
await writeFile(dir+'/README.txt','DRAFT ONLY — not deployable. Canonicals are proposals for all 13 tools, not approval. Sitemap includes only approved indexable routes when every publicly linked route is approved; otherwise empty. Current preview remains noindex. Review real domain, contact, actual source basis and release decisions; wire approved metadata into the production build only after a separate approval. No indexing or ads enabled.\n');
console.log('Draft metadata: '+Object.keys(plan.canonical).length+' proposed canonicals, '+plan.indexable.length+' approved indexable routes; '+dir+'; current build unchanged.');
