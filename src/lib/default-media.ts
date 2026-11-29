import type {MediaKind} from './local-media';
type Entry={id:number;kind:MediaKind;url:string};
export async function loadDefaultMedia(ids:Set<number>){
 const url=document.querySelector<HTMLMetaElement>('meta[name="atlas-default-media"]')?.content||'';
 const match=/^\/data\/media-index-([a-f0-9]{64})\.json$/.exec(url);
 const result=new Map<string,string>();if(!url)return result;if(!match)throw Error('Invalid default media index');
 const r=await fetch(url,{credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Media index unavailable');
 const bytes=await r.arrayBuffer();if(bytes.byteLength>1000000)throw Error('Media index exceeds budget');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==match[1])throw Error('Media index checksum mismatch');
 const data=JSON.parse(new TextDecoder().decode(bytes));if(data.schema!==1||!Array.isArray(data.rows)||data.rows.length>4053)throw Error('Invalid media index');
 for(const entry of data.rows as Entry[]){if(!ids.has(entry.id)||!['image','shiny','cry'].includes(entry.kind)||typeof entry.url!=='string'||!/^\/media\/[a-f0-9]{64}\.(png|jpg|webp|ogg|wav)$/.test(entry.url)||(entry.kind==='cry')!==/\.(ogg|wav)$/.test(entry.url))throw Error('Invalid media index entry');const key=entry.id+':'+entry.kind;if(result.has(key))throw Error('Duplicate media index entry');result.set(key,entry.url);}
 return result;
}
