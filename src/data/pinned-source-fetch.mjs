// Only pinned, immutable source URLs are passed here. A retry never changes the pin.
export async function fetchPinnedSource(url,{fetcher=fetch,delay=ms=>new Promise(r=>setTimeout(r,ms)),timeout=30000}={}){
 for(let attempt=0;attempt<2;attempt++){
  let response;
  try{response=await fetcher(url,{signal:AbortSignal.timeout(timeout),credentials:'omit',referrerPolicy:'no-referrer',cache:'force-cache'});}
  catch(error){if(attempt===1)throw error;await delay(350);continue;}
  if(attempt===0&&[408,425,429,500,502,503,504].includes(response.status)){await response.body?.cancel();await delay(350);continue;}
  return response;
 }
 throw Error('Unreachable pinned source retry state');
}
