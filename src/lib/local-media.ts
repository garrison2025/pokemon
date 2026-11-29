export type MediaKind='image'|'shiny'|'cry';
const imageTypes:Record<string,string>={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif'};
const audioTypes:Record<string,string>={ogg:'audio/ogg',mp3:'audio/mpeg',wav:'audio/wav'};
export function mediaKey(filename:string,mime:string,bytes:number,ids:Set<number>){
 const m=/^([1-9]\d{0,5})(-shiny)?\.(png|jpg|jpeg|webp|gif|ogg|mp3|wav)$/i.exec(filename);
 if(!m||!Number.isFinite(bytes)||bytes<=0||bytes>5*1024*1024||!ids.has(Number(m[1])))return null;
 const ext=m[3].toLowerCase(),image=imageTypes[ext],audio=audioTypes[ext];
 if(!image&&m[2])return null;
 if(mime&&mime!==image&&mime!==audio&&!(ext==='wav'&&mime==='audio/x-wav')&&!(ext==='ogg'&&mime==='application/ogg'))return null;
 return {id:Number(m[1]),kind:(image?(m[2]?'shiny':'image'):'cry') as MediaKind,key:Number(m[1])+':'+(image?(m[2]?'shiny':'image'):'cry')};
}
// A folder import can use exact source identifiers as well as numeric form IDs.
// Only an explicit shiny directory or filename suffix chooses the shiny slot.
export function canonicalMediaName(filename:string,relativePath:string,identifiers:Map<string,number>){
 const m=/^([a-z0-9][a-z0-9-]*?)(-shiny)?\.(png|jpg|jpeg|webp|gif|ogg|mp3|wav)$/i.exec(filename);
 if(!m)return null;
 const raw=m[1].toLowerCase(),id=/^[1-9]\d{0,5}$/.test(raw)?Number(raw):identifiers.get(raw);
 if(!id)return null;
 const ext=m[3].toLowerCase(),folder=relativePath.split('/').slice(0,-1).some(v=>v.toLowerCase()==='shiny');
 if((m[2]||folder)&&!imageTypes[ext])return null;
 return id+((m[2]||folder)&&imageTypes[ext]?'-shiny':'')+'.'+ext;
}
const dbName='atlas-local-media-v1',storeName='packs',recordKey='selected';
function database():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{const req=indexedDB.open(dbName,1);req.onupgradeneeded=()=>req.result.createObjectStore(storeName);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Local media storage is blocked by another tab'));});
}
async function storedFiles(action:'read'|'write'|'clear',files:File[]=[]):Promise<unknown>{
 const db=await database();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(storeName,action==='read'?'readonly':'readwrite'),store=tx.objectStore(storeName);
  const req=action==='read'?store.get(recordKey):action==='write'?store.put(files,recordKey):store.delete(recordKey);
  tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error||Error('Local media transaction aborted'));tx.onerror=()=>reject(tx.error||Error('Local media storage failed'));
 });}finally{db.close();}
}
export class LocalMedia{
 private urls=new Map<string,string>();
 private files:File[]=[];
 async save(){if(!this.files.length)throw Error('Choose local media first.');await storedFiles('write',this.files);}
 async forget(){await storedFiles('clear');}
 async restore(ids:Set<number>){const files=await storedFiles('read');if(files===undefined)return false;if(!Array.isArray(files)||!files.every(f=>f instanceof File))throw Error('Saved local media is invalid. Clear it and import again.');await this.replace(files,ids);return true;}
 get(id:number,kind:MediaKind){return this.urls.get(id+':'+kind);}
 count(kind:MediaKind){return [...this.urls.keys()].filter(k=>k.endsWith(':'+kind)).length;}
 clear(){for(const url of this.urls.values())URL.revokeObjectURL(url);this.urls.clear();this.files=[];}
 async replace(files:File[],ids:Set<number>,identifiers=new Map<string,number>()){
  if(files.length>4200||files.reduce((n,f)=>n+f.size,0)>100*1024*1024)throw Error('Choose at most 4,200 files and 100 MB total.');
  const next=new Map<string,string>(),seen=new Set<string>(),accepted:File[]=[];let skipped=0;
  try{
   for(const original of files){const name=canonicalMediaName(original.name,original.webkitRelativePath||'',identifiers);if(!name){skipped++;continue;}const file=name===original.name?original:new File([original],name,{type:original.type});const entry=mediaKey(file.name,file.type,file.size,ids);if(!entry){skipped++;continue;}
    if(seen.has(entry.key))throw Error('Duplicate media for record '+entry.id+' ('+entry.kind+'). Choose one file for each record and kind.');
    seen.add(entry.key);const url=URL.createObjectURL(file);
    try{if(entry.kind!=='cry'){const image=new Image();image.src=url;await image.decode();if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>16000000)throw Error('Invalid image dimensions');}
      else {const audio=document.createElement('audio');if(file.type&&!audio.canPlayType(file.type)&&file.type!=='application/ogg')throw Error('Unsupported audio format');}
      next.set(entry.key,url);accepted.push(file);
    }catch{URL.revokeObjectURL(url);skipped++;}
   }
   if(!next.size)throw Error('No valid media files for the current catalog.');
   this.clear();this.urls=next;this.files=accepted;return skipped;
  }catch(e){for(const url of next.values())URL.revokeObjectURL(url);throw e;}
 }
}
