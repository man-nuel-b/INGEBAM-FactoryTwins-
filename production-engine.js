export function evaluate(stages, hours, days, margin, investment, extraCost=0) {
 if(!Array.isArray(stages)||!stages.length||stages.length>100) throw new Error('Se requiere una línea de 1 a 100 etapas');
 for(const n of [hours,days,margin,investment,extraCost]) if(!Number.isFinite(n)||n<0) throw new Error('Valores no negativos y finitos requeridos');
 if(hours>24||days>31) throw new Error('Horas o días fuera de rango');
 const capacities=stages.map(s=>{if(!Number.isFinite(s.rate)||s.rate<0||!Number.isFinite(s.efficiency)||s.efficiency<0||s.efficiency>100||!Number.isInteger(s.machines)||s.machines<1||s.machines>100) throw new Error('Etapa inválida');return s.rate*s.efficiency/100*s.machines});
 const throughput=Math.min(...capacities), units=throughput*hours*days, contribution=units*margin-extraCost;
 if(![...capacities,units,contribution].every(Number.isFinite))throw new Error('Resultado fuera de rango');
 return {capacities,throughput,units,contribution,bottlenecks:stages.filter((s,i)=>capacities[i]===throughput).map(s=>s.name),investment};
}
export function compare(base,scenario){const gain=scenario.contribution-base.contribution;return {gain,payback:gain>0?scenario.investment/gain:null,roi:scenario.investment>0?(gain*12-scenario.investment)/scenario.investment*100:null};}
