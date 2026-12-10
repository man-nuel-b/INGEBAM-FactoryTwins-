import {parseProject, validateLayout} from './geometry.js';
import {simulate} from './production-engine.js';

// Explicit one-to-one assignment of production stages to existing layout assets.
// Distances are straight-line centre-to-centre, not traversable routes or safety clearances.
export function simulateLayout(rawProject, scenario, assignments) {
  const project = parseProject(rawProject);
  if (!project.name || project.equipment.some(e => !e.label)) throw Error('Nombres inválidos');
  if (validateLayout(project).errors.length) throw Error('Corrige los conflictos geométricos del proyecto');
  if (!Array.isArray(scenario?.stages) || !Array.isArray(assignments) ||
      assignments.length !== scenario.stages.length) throw Error('Asigna un equipo a cada etapa');
  const assets = new Map(project.equipment.map(e => [e.id, e]));
  const used = new Set();
  const stages = assignments.map((id, index) => {
    if (typeof id !== 'string' || !assets.has(id) || used.has(id)) throw Error('Equipo inexistente o repetido');
    used.add(id);
    const e = assets.get(id);
    return {index, equipmentId:e.id, label:e.label, x:e.x, z:e.z};
  });
  const result = simulate(scenario);
  const links = stages.slice(1).map((to, i) => {
    const from = stages[i];
    return {from:from.equipmentId, to:to.equipmentId, distanceM:Math.hypot(to.x-from.x,to.z-from.z)};
  });
  return {source:'simulated', project, stages, links,
    totalCentreDistanceM:links.reduce((sum,l)=>sum+l.distanceM,0),
    bottleneckEquipmentId:stages[result.bottleneck].equipmentId, result};
}
