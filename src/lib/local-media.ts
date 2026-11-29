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
export class LocalMedia{
 private urls=new Map<string,string>();
 get(id:number,kind:MediaKind){return this.urls.get(id+':'+kind);}
 count(kind:MediaKind){return [...this.urls.keys()].filter(k=>k.endsWith(':'+kind)).length;}
 clear(){for(const url of this.urls.values())URL.revokeObjectURL(url);this.urls.clear();}
 async replace(files:File[],ids:Set<number>){
  if(files.length>4200||files.reduce((n,f)=>n+f.size,0)>100*1024*1024)throw Error('Choose at most 4,200 files and 100 MB total.');
  const next=new Map<string,string>(),seen=new Set<string>();let skipped=0;
  try{
   for(const file of files){const entry=mediaKey(file.name,file.type,file.size,ids);if(!entry){skipped++;continue;}
    if(seen.has(entry.key))throw Error('Duplicate media for record '+entry.id+' ('+entry.kind+'). Choose one file for each record and kind.');
    seen.add(entry.key);const url=URL.createObjectURL(file);
    try{if(entry.kind!=='cry'){const image=new Image();image.src=url;await image.decode();if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>16000000)throw Error('Invalid image dimensions');}
      else {const audio=document.createElement('audio');if(file.type&&!audio.canPlayType(file.type)&&file.type!=='application/ogg')throw Error('Unsupported audio format');}
      next.set(entry.key,url);
    }catch{URL.revokeObjectURL(url);skipped++;}
   }
   if(!next.size)throw Error('No valid media files for the current catalog.');
   this.clear();this.urls=next;return skipped;
  }catch(e){for(const url of next.values())URL.revokeObjectURL(url);throw e;}
 }
}
