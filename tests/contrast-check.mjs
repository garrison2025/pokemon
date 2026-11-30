import assert from 'node:assert/strict';
export async function checkContrastSurfaces(page){
 const rows=await page.evaluate(()=>{
  const parse=v=>{const n=v.match(/^rgba?\(([^)]+)\)$/)?.[1].split(',').map(Number);return n?.length>=3?{rgb:n.slice(0,3),alpha:n[3]??1}:null;};
  const lum=x=>x.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
  const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
  const selectors=['.title-kicker','.player-intro h1','.player-intro>p','.section-heading .section-kicker','.section-heading h2','.tool-count','footer span','footer a','.quiz-session-controls>.fine','.creature-art:has(.stat-portrait) .fixture-mark','.stat-portrait text'];
  const out=[];for(const selector of selectors)for(const el of document.querySelectorAll(selector)){
   if(!el.getClientRects().length||!el.textContent?.trim())continue;
   const css=getComputedStyle(el),svg=el instanceof SVGElement,fg=parse(svg?css.fill:css.color);
   let bg=null,layer=el,opaque=true;
   if(svg){bg=parse(css.stroke);opaque=css.paintOrder.startsWith('stroke')&&parseFloat(css.strokeWidth)>=2;}
   else while(layer){const c=getComputedStyle(layer);if(Number(c.opacity)!==1||c.backgroundImage!=='none'){opaque=false;break;}const p=parse(c.backgroundColor);if(p?.alpha===1){bg=p;break;}if(p&&p.alpha!==0){opaque=false;break;}layer=layer.parentElement;}
   const large=parseFloat(css.fontSize)>=24||(parseFloat(css.fontSize)>=18.66&&Number(css.fontWeight)>=700);
   out.push({selector,svg,foreground:svg?css.fill:css.color,background:svg?css.stroke:bg?.rgb,ratio:fg&&bg?ratio(fg.rgb,bg.rgb):0,threshold:large?3:4.5,opaque:opaque&&fg?.alpha===1&&bg?.alpha===1});
  }return out;
 });
 assert.ok(rows.length>=8,'Contrast surface coverage incomplete');
 assert.ok(rows.every(r=>r.opaque&&r.ratio>=r.threshold),JSON.stringify(rows.filter(r=>!r.opaque||r.ratio<r.threshold)));
 return {count:rows.length,minRatio:Math.min(...rows.map(r=>r.ratio)),rows};
}
