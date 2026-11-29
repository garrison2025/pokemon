import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
const paths=['','favorite-pokemon-picker','pokemon-name-generator','pokemon-wheel','guess-the-pokemon','pokemon-type-calculator','random-pokemon-type-generator','pokemon-breeding-calculator','pokemon-nature-chart','pokemon-iv-calculator','compare-pokemon','pokemon-go-evolution-calculator','daily-pokemon-guess'];
const titles=new Set;
for(const p of paths){const html=await readFile(join('dist',p,'index.html'),'utf8');const title=html.match(/<title>(.*?)<\/title>/)?.[1];if(!title||titles.has(title)||[...html.matchAll(/<h1\b/g)].length!==1||!html.includes('noindex,nofollow')||!html.includes('id="tool-form"'))throw Error('Route audit failed: '+p);titles.add(title);}
async function scan(dir){for(const f of await readdir(dir,{withFileTypes:true})){const path=join(dir,f.name);if(f.isDirectory())await scan(path);else if(/\.(html|js|css|json)$/.test(f.name)){const s=await readFile(path,'utf8');if(/googlesyndication|adsterra|google-analytics\.com|raw\.githubusercontent\.com\/PokeAPI\/sprites/i.test(s))throw Error('Blocked resource in '+path);}}}
await scan('dist');console.log('13 preview tool routes: unique titles, H1, static form, noindex; resource scan passed.');
