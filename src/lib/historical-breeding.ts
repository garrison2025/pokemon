// Independent rule references, conditional on a compatible pair and available ability.
// https://bulbapedia.bulbagarden.net/wiki/Breeding
export const abilityGames=['Gen III–IV','Black / White','Black 2 / White 2','Gen VI–IX'] as const;
export const abilityPairs=['Female + male','Female + Ditto','Male / genderless + Ditto'] as const;
export type AbilityGame=typeof abilityGames[number];
export type AbilityPair=typeof abilityPairs[number];
export function hiddenAbilityOdds(game:AbilityGame,pair:AbilityPair,parentHidden:boolean,offspringHidden:boolean){
 if(!abilityGames.includes(game)||!abilityPairs.includes(pair))throw Error('Unsupported ability rule or pairing.');
 if(game==='Gen III–IV'||!parentHidden||!offspringHidden)return 0;
 if(game==='Gen VI–IX')return .6;
 if(pair!=='Female + male')return 0;
 return game==='Black / White'?.6:.8;
}
export const shinyGames=['Gen III','Gen IV','Black / White','Black 2 / White 2','Gen VI–VII','Sword / Shield or Scarlet / Violet'] as const;
export type ShinyGame=typeof shinyGames[number];
export function historicalShiny(game:ShinyGame,masuda:boolean,charm:boolean){
 if(!shinyGames.includes(game))throw Error('Unsupported shiny game.');
 const i=shinyGames.indexOf(game);
 if(masuda&&i===0)throw Error('Masuda method was introduced in Gen IV.');
 if(charm&&i<3)throw Error('Shiny Charm was introduced in Black 2 / White 2.');
 const denominator=i<4?8192:4096;
 const rolls=i===5?(masuda?(charm?8:6):charm?2:1):1+(masuda?(i===1?4:5):0)+(charm?2:0);
 return {denominator,rolls,probability:-Math.expm1(rolls*Math.log1p(-1/denominator))};
}
