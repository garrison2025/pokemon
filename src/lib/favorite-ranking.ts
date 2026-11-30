export type Ranking={groups:number[][];pending:number[];skipped:number[];lo:number;hi:number;decisions:number};
export function startRanking(ids:number[]):Ranking{if(!ids.length||new Set(ids).size!==ids.length)throw Error('Choose a nonempty unique pool.');return {groups:[[ids[0]]],pending:ids.slice(1),skipped:[],lo:0,hi:1,decisions:0};}
export function rivalIndex(s:Ranking){return Math.floor((s.lo+s.hi)/2)}
export function decide(s:Ranking,choice:'left'|'right'|'tie'|'skip'):Ranking{if(!s.pending.length)return s;const n:Ranking={...s,groups:s.groups.map(g=>[...g]),pending:[...s.pending],skipped:[...s.skipped],decisions:s.decisions+1};const candidate=n.pending[0],mid=rivalIndex(n);function advance(){n.pending.shift();n.lo=0;n.hi=n.groups.length;}
if(choice==='skip'){n.skipped.push(candidate);advance();return n;}
if(choice==='tie'){n.groups[mid].push(candidate);advance();return n;}
if(choice==='left')n.hi=mid;else n.lo=mid+1;
if(n.lo===n.hi){n.groups.splice(n.lo,0,[candidate]);advance();}return n;}
export function rankedRows(s:Ranking,limit:number){let rank=1;const rows:{rank:number;id:number}[]=[];for(const g of s.groups){if(rank>limit)break;for(const id of g)rows.push({rank,id});rank+=g.length;}return rows;}
export function validRanking(x:unknown,allowed:Set<number>):x is Ranking{if(!x||typeof x!=='object')return false;const s=x as Ranking;if(!Array.isArray(s.groups)||!s.groups.length||!s.groups.every(g=>Array.isArray(g)&&g.length>0)||!Array.isArray(s.pending)||!Array.isArray(s.skipped)||!Number.isInteger(s.lo)||!Number.isInteger(s.hi)||s.lo<0||s.hi>s.groups.length||s.lo>=s.hi||!Number.isInteger(s.decisions)||s.decisions<0)return false;const ids=[...s.groups.flat(),...s.pending,...s.skipped];return new Set(ids).size===ids.length&&ids.every(id=>allowed.has(id));}

export function moveRankGroup(s:Ranking,index:number,delta:-1|1):Ranking{if(s.pending.length||!Number.isInteger(index)||![-1,1].includes(delta)||index<0||index>=s.groups.length||index+delta<0||index+delta>=s.groups.length)return s;const groups=s.groups.map(g=>[...g]);[groups[index],groups[index+delta]]=[groups[index+delta],groups[index]];return {...s,groups};}
