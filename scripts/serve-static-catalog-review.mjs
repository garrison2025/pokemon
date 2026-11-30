// Serve the generated review site only on the loopback interface.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,join,extname} from 'node:path';
import {pathToFileURL} from 'node:url';
export async function serveStaticReview(port=0,directory='.private-static-review/site'){
 const root=resolve(directory);
 const lines=(await readFile(join(root,'_headers'),'utf8')).split(/\r?\n/);
 const headers={},dataHeaders={},provenanceHeaders={},mediaHeaders={},mediaIndexHeaders={};let scope='';
 for(const line of lines){
  if(!line.trim()||line.trim().startsWith('#'))continue;
  if(/^\S/.test(line)){scope=line.trim();continue;}
  const p=line.trim(),i=p.indexOf(':');if(i<0)continue;
  const target=scope==='/*'?headers:scope==='/data/pokemon-*'?dataHeaders:scope==='/data/provenance.json'?provenanceHeaders:scope==='/media/*'?mediaHeaders:scope==='/data/media-index-*'?mediaIndexHeaders:null;
  if(target)target[p.slice(0,i).trim()]=p.slice(i+1).trim();
 }
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.wav':'audio/wav','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8'};
 const server=createServer(async(req,res)=>{try{
  if(!['GET','HEAD'].includes(req.method))throw Error('Unsupported method');
  const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  let file=resolve(root,'.'+p);if(file!==root&&!file.startsWith(root+'/'))throw Error('Invalid path');
  if(p.endsWith('/'))file=join(file,'index.html');
  const body=await readFile(file);
  res.writeHead(200,{...headers,...(p.startsWith('/data/pokemon-')?dataHeaders:p==='/data/provenance.json'?provenanceHeaders:p.startsWith('/media/')?mediaHeaders:p.startsWith('/data/media-index-')?mediaIndexHeaders:{}),'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':/^(?:\/data\/pokemon-(catalog|evolution|egg-moves|learnset)-|\/data\/media-index-|\/media\/)/.test(p)?'public, max-age=31536000, immutable':'no-store','Content-Length':body.length});
  res.end(req.method==='HEAD'?undefined:body);
 }catch{res.writeHead(404,headers);res.end('Not found');}});
 await new Promise((ok,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',ok);});
 return {server,origin:'http://127.0.0.1:'+server.address().port};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const {origin}=await serveStaticReview(4324);console.log('Private static data review: '+origin+' (loopback only)');
}
