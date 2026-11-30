// Reference URLs only; no image copies, proxy, or commercial license claim.
export const artworkPin='c0542f7c51215d9672439012838c99f520596cbd';
const normalMissing=new Set([10264,10266,10268,10270]);
const shinyMissing=new Set<number>([10158,10159,10264,10266,10268,10270,10277,10309,10318,10322,10323]);
export function referenceArtwork(id:number,kind:'image'|'shiny'|'cry'){
 if(!Number.isInteger(id)||!((id>=1&&id<=1025)||(id>=10001&&id<=10326))||kind==='cry')return undefined;
 if((kind==='shiny'?shinyMissing:normalMissing).has(id))return undefined;
 return 'https://raw.githubusercontent.com/PokeAPI/sprites/'+artworkPin+'/sprites/pokemon/other/official-artwork/'+(kind==='shiny'?'shiny/':'')+id+'.png';
}
