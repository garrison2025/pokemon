import {loadCatalog} from './catalog-source.mjs';
import {validSnapshot} from './catalog-validation';
import localLicense from '../../public/notices/pokeapi-license.txt?raw';
// This module runs in a dedicated browser worker. Only progress and the serialized result cross the boundary.
const scope=globalThis as unknown as {postMessage:(data:unknown)=>void};
scope.postMessage({kind:'ready'});
void (async()=>{try{
 const data=await loadCatalog((completed,total)=>scope.postMessage({kind:'progress',completed,total}),{localLicense,browser:true,network:(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection});
 if(!validSnapshot(data))throw Error('Unexpected catalog schema');
 scope.postMessage({kind:'result',text:JSON.stringify(data)});
}catch(e){scope.postMessage({kind:'error',message:e instanceof Error?e.message:String(e)});}})();
