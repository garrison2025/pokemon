// CP multipliers from PvPoke pinned revision 04ee0835e80f30c45376415725c0039cbdd12c5e, MIT; see public/notices/PVPoke-LICENSE.txt.
// Index zero = level 1; only 1–51, half-level increments.
export const cpmValues=[0.0939999967813491,0.135137430784308,0.166397869586944,0.192650914456886,0.215732470154762,0.236572655026622,0.255720049142837,0.273530381100769,0.29024988412857,0.306057381335773,0.321087598800659,0.335445032295077,0.349212676286697,0.36245774877879,0.375235587358474,0.387592411085168,0.399567276239395,0.41119354951725,0.422500014305114,0.432926413410414,0.443107545375824,0.453059953871985,0.46279838681221,0.472336077786704,0.481684952974319,0.490855810259008,0.499858438968658,0.508701756943992,0.517393946647644,0.525942508771329,0.534354329109191,0.542635762230353,0.550792694091796,0.558830599438087,0.566754519939422,0.574569148039264,0.582278907299041,0.589887911977272,0.59740000963211,0.604823657502073,0.61215728521347,0.61940411056605,0.626567125320434,0.633649181622743,0.640652954578399,0.647580963301656,0.654435634613037,0.661219263506722,0.667934000492096,0.674581899290818,0.681164920330047,0.687684905887771,0.694143652915954,0.700542893277978,0.706884205341339,0.713169102333341,0.719399094581604,0.725575616972598,0.731700003147125,0.734741011137376,0.737769484519958,0.740785574597326,0.743789434432983,0.746781208702482,0.749761044979095,0.752729105305821,0.75568550825119,0.758630366519684,0.761563837528228,0.764486065255226,0.767397165298461,0.77029727397159,0.77318650484085,0.776064945942412,0.778932750225067,0.781790064808426,0.784636974334716,0.787473583646825,0.790300011634826,0.792803950958807,0.795300006866455,0.79780392148697,0.800300002098083,0.802803892322847,0.805299997329711,0.807803863460723,0.81029999256134,0.812803834895026,0.815299987792968,0.817803806620319,0.820299983024597,0.822803778631297,0.825299978256225,0.827803750922782,0.830299973487854,0.832803753381377,0.835300028324127,0.837803755931569,0.840300023555755,0.842803729034748,0.845300018787384] as readonly number[];
export type GoStats=readonly [number,number,number];
export type GoIV=readonly [number,number,number];
export type CandidateInput={before:GoStats;after:GoStats;currentCP:number|null;hp:number|null;level:number|null;ivs:readonly (number|null)[]};
function validStats(s:GoStats){return s.length===3&&s.every(v=>Number.isInteger(v)&&v>=1&&v<=999)}
export function goCP(s:GoStats,iv:GoIV,m:number){return Math.max(10,Math.floor((s[0]+iv[0])*Math.sqrt(s[1]+iv[1])*Math.sqrt(s[2]+iv[2])*m*m/10))}
export function solveGo(x:CandidateInput){
 if(!validStats(x.before)||!validStats(x.after)||x.ivs.length!==3||x.ivs.some(v=>v!==null&&(!Number.isInteger(v)||v<0||v>15)))throw Error('Invalid stats or IVs.');
 if(x.level!==null&&(!Number.isFinite(x.level)||x.level<1||x.level>51||!Number.isInteger((x.level-1)*2)))throw Error('Level must be 1–51 in half-level steps.');
 if(x.currentCP!==null&&(!Number.isInteger(x.currentCP)||x.currentCP<10||x.currentCP>100000))throw Error('Current CP must be a whole number from 10.');
 if(x.hp!==null&&(!Number.isInteger(x.hp)||x.hp<10||x.hp>10000))throw Error('Current HP must be a whole number from 10.');
 if(x.currentCP===null&&(x.level===null||x.ivs.some(v=>v===null)))throw Error('Enter current CP when the level or any IV is unknown.');
 const ivs=x.ivs.map(v=>v===null?Array.from({length:16},(_,i)=>i):[v]);
 const outcomes:number[]=[];let count=0,min=Infinity,max=-Infinity,minLevel=Infinity,maxLevel=-Infinity,first:{level:number;ivs:GoIV;before:number;after:number}|null=null;
 for(const [i,m] of cpmValues.entries()){const level=1+i/2;if(x.level!==null&&level!==x.level)continue;
 for(const s of ivs[2]){if(x.hp!==null&&Math.max(10,Math.floor((x.before[2]+s)*m))!==x.hp)continue;
 for(const d of ivs[1])for(const a of ivs[0]){const iv:GoIV=[a,d,s],before=goCP(x.before,iv,m);if(x.currentCP!==null&&before!==x.currentCP)continue;const after=goCP(x.after,iv,m);count++;outcomes.push(after);min=Math.min(min,after);max=Math.max(max,after);minLevel=Math.min(minLevel,level);maxLevel=Math.max(maxLevel,level);if(!first)first={level,ivs:iv,before,after};}}
 }
 if(!count)return null;outcomes.sort((a,b)=>a-b);const median=(outcomes[Math.floor((count-1)/2)]+outcomes[Math.floor(count/2)])/2;return {count,min,max,median,minLevel,maxLevel,first};
}
