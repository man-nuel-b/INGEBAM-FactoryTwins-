import {orientedCorners,intersectsSAT,parseProject,validateLayout} from './geometry.js';
// Search bounded grid positions, nearest to preferred point first. No mutation.
export function findFreePosition(project,e,preferred={x:0,z:0}){
 const corners=orientedCorners({...e,x:0,z:0}),hx=Math.max(...corners.map(p=>Math.abs(p[0]))),hz=Math.max(...corners.map(p=>Math.abs(p[1])));
 const bx=project.site.width/2-.1-hx,bz=project.site.depth/2-.1-hz;
 if(bx<0||bz<0)return null;
 const others=project.equipment.filter(m=>m.id!==e.id).map(m=>({m,c:orientedCorners(m)}));
 const valid=(x,z)=>{const c=orientedCorners({...e,x,z});return others.every(o=>!intersectsSAT(c,o.c))};
 const clamp=(v,b)=>Math.max(-b,Math.min(b,v));
 const px=clamp(preferred.x,bx),pz=clamp(preferred.z,bz);
 if(valid(px,pz))return {x:px,z:pz};
 const step=.5;const candidates=[];
 for(let x=-bx;x<=bx+1e-8;x+=step)for(let z=-bz;z<=bz+1e-8;z+=step)candidates.push([x,z,(x-px)**2+(z-pz)**2]);
 candidates.sort((a,b)=>a[2]-b[2]);
 for(const [x,z] of candidates){const xx=Math.round(x*1000)/1000,zz=Math.round(z*1000)/1000;if(Math.abs(xx)<=bx&&Math.abs(zz)<=bz&&valid(xx,zz))return {x:xx,z:zz}}
 return null;
}
export function layoutMetrics(p){const area=p.site.width*p.site.depth,footprint=p.equipment.reduce((s,e)=>s+e.w*e.d,0);return {area,footprint,ratio:100*footprint/area,issues:validateLayout(p).errors.length}}
export function validateDraft(p){const parsed=parseProject(p);if(!parsed.name||parsed.equipment.some(e=>!e.label))throw Error('Los nombres no pueden quedar vacíos.');return parsed}
