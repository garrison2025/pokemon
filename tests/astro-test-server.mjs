// Own the actual Astro child, not an npm wrapper which can orphan its subprocess.
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
export function startAstroTestServer(mode,port){
 if(!['preview','dev'].includes(mode)||!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid test server parameters');
 const child=spawn(process.execPath,[resolve('node_modules/astro/bin/astro.mjs'),mode,'--host','127.0.0.1','--port',String(port)],{stdio:'inherit'});
 let done=false;let failure;
 const closed=new Promise(resolve=>{child.once('error',e=>{failure=e;});child.once('close',(code,signal)=>{done=true;resolve({code,signal});});});
 return {async stop(){
  if(!done)child.kill('SIGTERM');
  const timeout=new AbortController();
  try{const stopped=await Promise.race([closed.then(()=>true),delay(10000,false,{signal:timeout.signal})]);if(!stopped){child.kill('SIGKILL');const exited=await Promise.race([closed.then(()=>true),delay(5000,false,{signal:timeout.signal})]);if(!exited)throw Error('Astro test process did not stop');}}
  finally{timeout.abort();}
  if(failure)throw failure;
 }};
}
