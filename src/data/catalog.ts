import {creatures as fixtures,stats} from './fixtures';
export {stats};
export type Creature={id:number;name:string;generation:number;types:string[];stats:number[];stage:string;rarity:string;ability:string;abilities?:{name:string;hidden:boolean}[];heightDm?:number;weightHg?:number;evolvesFrom?:number|null;speciesId?:number;isDefault?:boolean;category?:string;regional?:string|null;battleOnly?:boolean;eggGroups?:string[];genderRate?:number;identifier?:string};
type LocalCatalog={schema:number;pin:string;records:Creature[]};
const local=import.meta.glob('./local-catalog.json',{eager:true,import:'default'}) as Record<string,LocalCatalog>;
const snapshot=import.meta.env.DEV?local['./local-catalog.json']:undefined;
export const realCatalog=!!snapshot;
export const catalogKey=realCatalog?'local-v2-'+snapshot!.pin.slice(0,12):'fixture-v1';
export const creatures:Creature[]=snapshot?.records??fixtures;
