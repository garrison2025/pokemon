// Game rule: https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_breeding
export type BreedingDV={defense:number;special:number};
export function gen2Relatedness(a:BreedingDV,b:BreedingDV){
 for(const p of [a,b])for(const v of [p.defense,p.special])
  if(!Number.isInteger(v)||v<0||v>15)throw Error('Generation II DVs must be whole numbers from 0 to 15.');
 return a.defense===b.defense&&(a.special===b.special||Math.abs(a.special-b.special)===8);
}
