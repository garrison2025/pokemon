import {existsSync} from 'node:fs';
if(existsSync(new URL('../src/data/local-catalog.json',import.meta.url))){console.error('Local source-review data cannot be included in any deployable build. Remove local-catalog.json before build.');process.exit(1);}
const profile=process.env.RELEASE_PROFILE||'private-preview';
if(profile!=='private-preview'||['ENABLE_ADS','ENABLE_ANALYTICS','ENABLE_SPRITES','ENABLE_CRIES'].some(k=>process.env[k]&&process.env[k]!=='false')){console.error('Production/commercial release blocked: rights, data and functional approvals pending.');process.exit(1);}
console.log('Development build only. Restrict hosted previews with access control; noindex is not privacy.');
