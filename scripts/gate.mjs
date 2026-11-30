import {existsSync,readdirSync} from 'node:fs';
if(existsSync(new URL('../public/media/',import.meta.url))){console.error('Default media must be assembled through the approved public media pipeline, never copied into preview.');process.exit(1);}
const dataDir=new URL('../public/data/',import.meta.url);
if(existsSync(dataDir)&&readdirSync(dataDir).some(n=>/^(pokemon-catalog-|pokemon-evolution-|pokemon-egg-moves-|pokemon-learnset-|media-index-)/.test(n))){console.error('Static catalog redistribution is not approved. Remove generated data from public/data.');process.exit(1);}
if(existsSync(new URL('../src/data/local-catalog.json',import.meta.url))){console.error('Local source-review data cannot be included in any deployable build. Remove local-catalog.json before build.');process.exit(1);}
const profile=process.env.RELEASE_PROFILE||'private-preview';
if(profile!=='private-preview'||['ENABLE_ADS','ENABLE_ANALYTICS','ENABLE_SPRITES','ENABLE_CRIES'].some(k=>process.env[k]&&process.env[k]!=='false')){console.error('Production/commercial release blocked: rights, data and functional approvals pending.');process.exit(1);}
console.log('Development build only. Restrict hosted previews with access control; noindex is not privacy.');
