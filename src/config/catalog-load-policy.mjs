// These tasks actually need a species pool to deliver their default result.
export const autoCatalogTools=Object.freeze(['G01','G02','G05','G11','G13']);
export function needsAutoCatalog(tool,explicitRealLink=false){return explicitRealLink||autoCatalogTools.includes(tool);}
export function requiresCatalogForMode(tool,mode,source){return tool==='G04'&&(source==='Catalog pool'||mode==='Adventure')||tool==='G07'&&mode==='Existing dual types';}
