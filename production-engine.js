export function simulate(p){
 const {stages,hours,demand,price,rawCost,fixed}=p;
 if(!Array.isArray(stages)||stages.length<2||stages.length>12||![hours,demand,price,rawCost,fixed].every(Number.isFinite)||hours<1||hours>24||!Number.isInteger(hours*2)||[demand,price,rawCost,fixed].some(x=>x<0)||demand>100000||price>100000000||rawCost>100000000||fixed>1000000000)throw Error("Parámetros inválidos");
 for(const s of stages)if(![s.rate,s.avail,s.yield,s.buffer].every(Number.isFinite)||s.rate<0||s.rate>100000||s.avail<0||s.avail>100||s.yield<0||s.yield>100||s.buffer<0||s.buffer>100000)throw Error("Etapa inválida");
 const n=stages.length,q=Array(n).fill(0),processed=Array(n).fill(0),scrap=Array(n).fill(0),blocked=Array(n).fill(0),starved=Array(n).fill(0),peak=Array(n).fill(0);
 let supplied=0,finished=0,sold=0,stock=0;
 const frames=[{minute:0,queues:q.slice(),work:Array(n).fill(0),finished:0,sold:0,waste:0}],history=[],minutes=Math.round(hours*60);
 for(let t=0;t<minutes;t++){
  const stepWork=Array(n).fill(0);
  for(let i=n-1;i>=0;i--){
   const s=stages[i],cap=s.rate*s.avail/100/60,y=s.yield/100;
   const available=i===0?cap:q[i-1];
   const space=i===n-1?Infinity:Math.max(0,s.buffer-q[i]);
   const possible=y>0?space/y:Infinity;
   const work=Math.min(cap,available,possible);
   starved[i]+=Math.max(0,cap-Math.min(cap,available));
   blocked[i]+=Math.max(0,Math.min(cap,available)-work);
   if(i===0)supplied+=work;else q[i-1]-=work;
   stepWork[i]=work;processed[i]+=work;scrap[i]+=work*(1-y);
   if(i===n-1){finished+=work*y;stock+=work*y;}else{q[i]+=work*y;peak[i]=Math.max(peak[i],q[i]);}
  }
  const sale=Math.min(stock,demand/60);stock-=sale;sold+=sale;
  frames.push({minute:t+1,queues:q.slice(),work:stepWork,finished,sold,waste:scrap.reduce((a,b)=>a+b,0)});
  if((t+1)%30===0||t===minutes-1)history.push({minute:t+1,finished,sold,wip:q.reduce((a,b)=>a+b,0)});
 }
 const waste=scrap.reduce((a,b)=>a+b,0),wip=q.reduce((a,b)=>a+b,0);
 const effective=stages.map((s,i)=>stages.slice(i).reduce((v,x)=>v*x.yield/100,s.rate*s.avail/100));
 const bottleneck=effective.indexOf(Math.min(...effective));
 return {supplied,finished,sold,stock,waste,wip,processed,scrap,blocked,starved,peak,history,frames,bottleneck,balance:supplied-finished-waste-wip,result:sold*price-supplied*rawCost-fixed};
}

export function evaluateInvestment(baseDay,scenarioDay,days,investment,cost){
 if(![baseDay,scenarioDay,days,investment,cost].every(Number.isFinite)||!Number.isInteger(days)||days<1||days>31||investment<0||cost<0)throw Error('Parámetros financieros inválidos');
 const gain=(scenarioDay-baseDay)*days-cost,annualNet=gain*12-investment,payback=gain>0?investment/gain:null,roi=investment>0?annualNet/investment*100:null;
 if(![gain,annualNet,payback??0,roi??0].every(Number.isFinite))throw Error('Resultado financiero fuera de rango');
 return {gain,annualNet,payback,roi};
}
