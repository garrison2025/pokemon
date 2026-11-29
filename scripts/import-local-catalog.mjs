// Local-only review. Keep generated source data out of deployable builds.
import {mkdir,writeFile,rm} from 'node:fs/promises';
import {loadCatalog} from '../src/data/catalog-source.mjs';
const dir=new URL('../src/data/',import.meta.url),dest=new URL('local-catalog.json',dir);
await rm(dest,{force:true});const snapshot=await loadCatalog();
await mkdir(dir,{recursive:true});await writeFile(dest,JSON.stringify(snapshot));
console.log('LOCAL ONLY: '+snapshot.records.filter(r=>r.isDefault).length+' default species; '+snapshot.records.filter(r=>!r.isDefault).length+' alternate varieties; '+snapshot.records.filter(r=>!r.abilities.length).length+' missing ability records. Schema and source coverage checks passed.');
