export const pin:string;
export const files:string[];
export function loadCatalog(onProgress?:(completed:number,total:number)=>void,options?:{localLicense?:string;browser?:boolean;network?:{saveData?:boolean;effectiveType?:string}}):Promise<{schema:number;source:string;pin:string;manifest:Record<string,unknown>;license:string;records:import('./catalog').Creature[]}>;

export function csv(text:string):Record<string,string>[];

export function mapBounded<T,R>(items:readonly T[],limit:number,worker:(item:T)=>Promise<R>):Promise<R[]>;

export function catalogDownloadPlan(network?:{saveData?:boolean;effectiveType?:string},browser?:boolean):{order:string[];concurrency:number};
