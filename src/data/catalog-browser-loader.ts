import {validSnapshot} from './catalog-validation';
type Progress=(completed:number,total:number)=>void;
async function mainThreadFallback(progress:Progress){
 const {loadCatalog}=await import('./catalog-source.mjs');
 const {default:localLicense}=await import('../../public/notices/pokeapi-license.txt?raw');
 const snapshot=await loadCatalog(progress,{localLicense,browser:true,network:(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection});
 if(!validSnapshot(snapshot))throw Error('Unexpected catalog schema');
 return JSON.stringify(snapshot);
}
// Prefer off-main-thread parsing and normalization. Only a failed worker startup
// may use the old path; never repeat 17 source requests after a running worker fails.
export async function loadBrowserCatalog(progress:Progress,signal?:AbortSignal):Promise<string>{
 if(signal?.aborted)throw Error('Catalog loading cancelled');
 if(typeof Worker==='undefined')return mainThreadFallback(progress);
 let worker:Worker;
 try{worker=new Worker(new URL('./catalog-worker.ts',import.meta.url),{type:'module'});}catch{return mainThreadFallback(progress);}
 return new Promise<string>((resolve,reject)=>{
  let ready=false,settled=false;
  const finish=(error?:Error,text?:string)=>{if(settled)return;settled=true;clearTimeout(timer);clearTimeout(deadline);worker.terminate();signal?.removeEventListener('abort',abort);if(error)reject(error);else resolve(text!);};
  const startupFallback=()=>{if(settled)return;settled=true;clearTimeout(timer);clearTimeout(deadline);worker.terminate();signal?.removeEventListener('abort',abort);void mainThreadFallback(progress).then(resolve,reject);};
  const timer=setTimeout(()=>{if(!ready)startupFallback();},8000);
  const deadline=setTimeout(()=>finish(Error('Catalog loading exceeded the time limit')),240000);
  const abort=()=>finish(Error('Catalog loading cancelled'));
  signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted){abort();return;}
  worker.onmessage=event=>{
   const data=event.data;
   if(data?.kind==='ready'){ready=true;clearTimeout(timer);}
   else if(data?.kind==='progress'&&ready)progress(data.completed,data.total);
   else if(data?.kind==='result'&&ready&&typeof data.text==='string'&&data.text.length<=2500000)finish(undefined,data.text);
   else if(data?.kind==='error'&&ready)finish(Error(String(data.message)));
  };
  worker.onerror=()=>{if(!ready)startupFallback();else finish(Error('Catalog worker failed'));};
  worker.onmessageerror=()=>finish(Error('Catalog worker result could not be read'));
 });
}
