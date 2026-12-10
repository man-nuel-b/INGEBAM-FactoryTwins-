import {simulateLayout} from './layout-production.js';

// Controlled comparison: same equipment, same building, same stage mapping and
// same production assumptions. Only positions/rotations may change.
// The unit-metre indicator counts material processed by the receiving stage;
// it omits inventory still waiting, detours, handling time and return journeys.
export function compareLayouts(base, alternative, scenario, assignments, options={}) {
  const {costPerUnitMetre=0, days=22}=options;
  if(!Number.isFinite(costPerUnitMetre)||costPerUnitMetre<0||costPerUnitMetre>1000000||
    !Number.isInteger(days)||days<1||days>31) throw Error('Parámetros de transporte inválidos');
  const a=simulateLayout(base,scenario,assignments), b=simulateLayout(alternative,scenario,assignments);
  const p=a.project,q=b.project;
  if(p.site.width!==q.site.width||p.site.depth!==q.site.depth||p.equipment.length!==q.equipment.length)
    throw Error('La comparación exige la misma nave y los mismos equipos');
  const byId=new Map(q.equipment.map(e=>[e.id,e]));
  for(const e of p.equipment){
    const other=byId.get(e.id);
    if(!other||['kind','w','d','h'].some(k=>e[k]!==other[k]))throw Error('Los equipos deben conservar ID, tipo y dimensiones');
  }
  const links=a.links.map((link,i)=>{
    const units=a.result.processed[i+1], baseM=link.distanceM, alternativeM=b.links[i].distanceM;
    return {from:link.from,to:link.to,units,baseM,alternativeM,savedUnitMetres:units*(baseM-alternativeM)};
  });
  const summarize=key=>links.reduce((sum,l)=>sum+l.units*l[key],0);
  const baseUnitMetres=summarize('baseM'), alternativeUnitMetres=summarize('alternativeM');
  const savedUnitMetres=baseUnitMetres-alternativeUnitMetres;
  return {source:'simulated',baseDistanceM:a.totalCentreDistanceM,alternativeDistanceM:b.totalCentreDistanceM,
    baseUnitMetres,alternativeUnitMetres,savedUnitMetres,
    distanceReductionPct:a.totalCentreDistanceM>0?100*(a.totalCentreDistanceM-b.totalCentreDistanceM)/a.totalCentreDistanceM:null,
    estimatedMonthlyHandlingDifference:savedUnitMetres*costPerUnitMetre*days,
    costPerUnitMetre,days,links,finishedUnits:a.result.finished};
}
