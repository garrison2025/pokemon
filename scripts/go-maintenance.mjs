import assert from 'node:assert/strict';
import {normalizeGo} from '../src/lib/go-source.ts';
import {solveGo,cpmValues} from '../src/lib/go-engine.ts';
export function auditGo(statsRows,evolutionRows){
 assert.ok(Array.isArray(statsRows)&&statsRows.length>=1000,'GO stats coverage collapsed');
 assert.ok(Array.isArray(evolutionRows)&&evolutionRows.length>=350,'GO evolution coverage collapsed');
 const data=normalizeGo(statsRows,evolutionRows);
 const edges=Object.values(data.branches).flat();
 assert.ok(data.records.length>=1000&&edges.length>=350,'GO normalized coverage collapsed');
 const inputEdges=evolutionRows.reduce((n,r)=>n+(Array.isArray(r.evolutions)?r.evolutions.length:0),0);
 assert.ok(data.omitted<=Math.max(25,Math.ceil((statsRows.length+inputEdges)*.05)),'Too many omitted GO rows/edges');
 const from=data.records.find(r=>r.key==='1:Normal'),to=data.records.find(r=>r.key==='2:Normal');
 assert.ok(from&&to,'Known GO species absent');assert.deepEqual(to.stats,[151,143,155],'Known CP fixture changed; review source');
 assert.ok(data.branches[from.key].some(b=>b.to===to.key&&b.candy===25),'Known GO evolution or candy cost changed');
 const answer=solveGo({before:from.stats,after:to.stats,currentCP:null,hp:null,level:20,ivs:[15,15,15]});
 const reference=Math.floor(166*Math.sqrt(158)*Math.sqrt(170)*.597400009632110**2/10);
 assert.equal(cpmValues[38],.597400009632110);assert.equal(answer?.count,1);assert.equal(answer?.min,reference);assert.equal(answer?.max,reference);
 return {records:data.records.length,edges:edges.length,omitted:data.omitted,inputEdges,knownEvolution:'1:Normal -> 2:Normal',level20PerfectEvolutionCP:reference,pass:true};
}
