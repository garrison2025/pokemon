// Stable daily challenge cohort preserves the original 1..1025 national IDs and original seeded order.
export const dailyCohortSize=1025;
export function fixedDailyPool(records){
 const pool=records.filter(r=>r.isDefault&&r.id>=1&&r.id<=dailyCohortSize).sort((a,b)=>a.id-b.id);
 if(pool.length!==dailyCohortSize||pool.some((r,i)=>r.id!==i+1))throw Error('Daily challenge cohort incomplete. Reload verified game data.');
 return pool;
}
// Migrate lazily, never overwrite a newer saved record or delete user history. Demo uses separate keys.
export function readMigratedToolValue(key,tool,versions,read,write){
 const current=read(key);if(current!==null)return current;
 const root='atlas:v1:'+tool+':real';
 if(key!==root&&!key.startsWith(root+':'))return null;
 const suffix=key.slice(root.length);
 for(const version of versions){
  const old=read('atlas:v1:'+tool+':'+version+suffix);
  if(old!==null){write(key,old);return old;}
 }
 return null;
}
// Only recognized generated caches are disposable. Keep a single previous static snapshot for rollback.
export function pruneCatalogCaches(storage,active){
 const keys=Array.from({length:storage.length},(_,i)=>storage.key(i)).filter(k=>typeof k==='string');
 const hosted=keys.filter(k=>/^atlas:catalog:v2\\.1:[a-f0-9]{12}$/.test(k));
 const statics=keys.filter(k=>/^atlas:static-catalog:[a-f0-9]{64}$/.test(k));
 if(active.startsWith('atlas:catalog:')){
  for(const key of hosted)if(key!==active)storage.removeItem(key);
 }else if(active.startsWith('atlas:static-catalog:')){
  const prior=statics.filter(k=>k!==active).at(-1);
  for(const key of statics)if(key!==active&&key!==prior)storage.removeItem(key);
 }
}
