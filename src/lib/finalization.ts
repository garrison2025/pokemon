import type {Ranking} from './favorite-ranking';
export function favoritesByType(s:Ranking,types:string[],lookup:(id:number)=>string[]|undefined){return types.map(type=>{const best=s.groups.find(g=>g.some(id=>lookup(id)?.includes(type)));return {type,ids:best?.filter(id=>lookup(id)?.includes(type))||[]};});}
export function wheelPool(custom:string,catalog:string[]|null){const raw=catalog??custom.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);if(!catalog&&(raw.length>100||raw.some(s=>s.length>80)))throw Error('Maximum 100 custom entries, 80 characters each.');const unique=[...new Set(raw)];if(!unique.length)throw Error('No eligible candidates. Edit the list or filters.');return unique;}
export type Species={id:number;speciesId?:number;name:string;isDefault?:boolean;evolvesFrom?:number|null;eggGroups?:string[];hatchCounter?:number|null};
export function offspringCandidate(a:Species,b:Species,sa:string,sb:string,all:Species[]){const da=a.eggGroups?.includes('Ditto'),db=b.eggGroups?.includes('Ditto');if(da&&db)return null;const parent=da?b:db?a:sa==='Female'&&sb==='Male'?a:sb==='Female'&&sa==='Male'?b:null;if(!parent)return null;const map=new Map(all.filter(x=>x.isDefault).map(x=>[x.speciesId??x.id,x]));const seen=new Set<number>();let root=parent;while(root.evolvesFrom){if(seen.has(root.id))return null;seen.add(root.id);const next=map.get(root.evolvesFrom);if(!next)return null;root=next;}return root;}

// Single-egg reference ranges for ordinary walking, excluding temporary powers and special dates.
// https://bulbapedia.bulbagarden.net/wiki/Egg_Cycle
const hatchRules={
 'Sword/Shield':{steps:128,extra:0,boost:true},
 'Scarlet/Violet':{steps:128,extra:1,boost:false},
 'Gen II':{steps:256,extra:0,boost:false},
 'Ruby/Sapphire/FireRed/LeafGreen':{steps:256,extra:1,boost:false},
 'Emerald':{steps:256,extra:1,boost:true},
 'Gen IV':{steps:255,extra:1,boost:true},
 'Gen V–VI':{steps:257,extra:0,boost:true},
 'Gen VII (Alola)':{steps:256,extra:0,boost:true}
} as const;
export type HatchGame=keyof typeof hatchRules;
export const hatchGames=Object.keys(hatchRules) as HatchGame[];
export function hatchBoostSupported(game:HatchGame){return hatchRules[game]?.boost===true;}
export function hatchEstimate(counter:number,game:HatchGame,boost:boolean){
 if(!Number.isInteger(counter)||counter<1||counter>1000)throw Error('Invalid source egg cycle counter.');
 if(!Object.hasOwn(hatchRules,game))throw Error('Unsupported game.');
 const r=hatchRules[game];
 if(boost&&!r.boost)throw Error('Ability-boosted egg cycles are not modeled for this game.');
 const cycles=Math.ceil(counter/(boost?2:1))+r.extra;
 return {cycles,minSteps:(cycles-1)*r.steps+1,maxSteps:cycles*r.steps};
}
