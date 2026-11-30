import {coverage} from '../data/catalog-version.mjs';
// Reference URLs only; no image copies, proxy, or commercial license claim.
export const artworkPin=coverage.pins.art;
const normalMissing=new Set<number>(coverage.normalMissing);
const shinyMissing=new Set<number>(coverage.shinyMissing);
export function referenceArtwork(id:number,kind:'image'|'shiny'|'cry'){
 if(!Number.isInteger(id)||!((id>=1&&id<=coverage.defaultSpecies)||(id>=10001&&id<=10000+coverage.alternateVarieties))||kind==='cry')return undefined;
 if((kind==='shiny'?shinyMissing:normalMissing).has(id))return undefined;
 return 'https://raw.githubusercontent.com/PokeAPI/sprites/'+artworkPin+'/sprites/pokemon/other/official-artwork/'+(kind==='shiny'?'shiny/':'')+id+'.png';
}
