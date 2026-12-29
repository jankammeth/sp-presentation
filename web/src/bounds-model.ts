import archive from '../../assets/box-bounds/corridor.json';
export const corridor=archive;
export type Vec=[number,number,number];
export type BoundRobot={knots:number[];coefficients:number[][][]};
function value(coefficients:number[][],h:number,order:number):Vec{
  const out=[0,0,0] as Vec;
  for(let power=order;power<4;power++){
    let factor=1;for(let k=0;k<order;k++)factor*=power-k;
    for(let axis=0;axis<3;axis++)out[axis]+=coefficients[power][axis]*factor*h**(power-order);
  }
  return out;
}
export function boundedPosition(robot:BoundRobot,time:number,order=0):Vec{
  const t=Math.max(robot.knots[0],Math.min(robot.knots.at(-1)!,time));let i=0;
  while(i<robot.coefficients.length-1&&robot.knots[i+1]<=t)i++;
  return value(robot.coefficients[i],t-robot.knots[i],order);
}
/** Exact cubic Béziers, including degree-elevated quadratic and linear traces. */
export function boundedBeziers(robot:BoundRobot,end=corridor.duration,order=0){
  return robot.coefficients.flatMap((c,i)=>{
    const a=robot.knots[i],b=Math.min(end,robot.knots[i+1]);if(b<=a)return [];
    const h=b-a,p=value(c,0,order),q=value(c,h,order),v=value(c,0,order+1),w=value(c,h,order+1);
    return [{start:a,end:b,points:[p,p.map((x,k)=>x+h*v[k]/3),q.map((x,k)=>x-h*w[k]/3),q] as Vec[]}];
  });
}
export const boundTimes={
  position:(corridor.traces[0].intervals[0][0]+corridor.traces[1].intervals[0][0])/2,
  velocity:(Math.max(corridor.traces[0].intervals[0][0],corridor.traces[1].intervals[0][0])+
    Math.min(corridor.traces[0].intervals[0][1],corridor.traces[1].intervals[0][1]))/2,
  acceleration:(corridor.traces[2].intervals[0][0]+corridor.traces[2].intervals[0][1])/2,
};
export const activeBounds=(time:number)=>corridor.traces.map(trace=>trace.intervals.some(([a,b])=>time>=a&&time<=b));
export function traceRange(index:number){
  const trace=corridor.traces[index],values=[0,...trace.points.map(p=>p[1]),...([trace.lower,trace.upper].filter(v=>v!==null) as number[])];
  return [Math.min(...values),Math.max(...values)];
}
