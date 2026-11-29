import {types} from './engine.ts';
type Candidate={id:number;name:string;generation:number;types:string[];isDefault?:boolean};
export type FavoriteGrid=Record<string,number>;
export const cellKey=(gen:number,type:string)=>gen+':'+type;
export function gridCandidates(pool:Candidate[],gen:number,type:string){
 if(!Number.isInteger(gen)||gen<1||gen>9||!types.includes(type))return [];
 return pool.filter(c=>c.generation===gen&&c.isDefault!==false&&c.types.includes(type)).sort((a,b)=>a.name.localeCompare(b.name,'en')||a.id-b.id);
}
export function readGrid(raw:unknown,pool:Candidate[]):FavoriteGrid{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
 const clean:FavoriteGrid={};
 for(const [key,value] of Object.entries(raw)){
  const m=/^([1-9]):([A-Za-z]+)$/.exec(key);
  if(m&&Number.isInteger(value)&&gridCandidates(pool,Number(m[1]),m[2]).some(c=>c.id===value))clean[key]=value as number;
 }
 return clean;
}
export function gridCSV(grid:FavoriteGrid,pool:Candidate[]){
 const clean=readGrid(grid,pool),byId=new Map(pool.map(c=>[c.id,c]));
 return ['Generation,Type,Name,Record ID',...Array.from({length:9},(_,i)=>i+1).flatMap(g=>types.flatMap(t=>{
  const id=clean[cellKey(g,t)];if(id===undefined)return [];
  const name=byId.get(id)!.name.replaceAll('"','""');
  return [g+','+t+',"'+name+'",'+id];
 }))].join('\n');
}
