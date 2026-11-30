export const dailyCohortSize:number;
export function fixedDailyPool<T extends {id:number;isDefault?:boolean}>(records:readonly T[]):T[];
export function readMigratedToolValue(key:string,tool:string,versions:readonly string[],read:(key:string)=>string|null,write:(key:string,value:string)=>unknown):string|null;
export function pruneCatalogCaches(storage:Pick<Storage,'length'|'key'|'removeItem'>,active:string):void;
