import clip from '../../assets/priority-planning/clip.json';
import evidence from '../../assets/priority-planning/evidence.json';
export {evidence};
export const priorityClip=clip;
export type Vec=[number,number,number];
export type PriorityRobot={knots:number[];coefficients:number[][][]};
export function priorityPosition(robot:PriorityRobot,time:number,order=0):Vec{
  const t=Math.max(robot.knots[0],Math.min(robot.knots.at(-1)!,time));let i=0;
  while(i<robot.coefficients.length-1&&robot.knots[i+1]<=t)i++;
  const h=t-robot.knots[i],c=robot.coefficients[i];
  if(order===1)return c[1].map((v,k)=>v+2*h*c[2][k]+3*h*h*c[3][k]) as Vec;
  return c[0].map((v,k)=>v+h*(c[1][k]+h*(c[2][k]+h*c[3][k]))) as Vec;
}
export function priorityBeziers(robot:PriorityRobot,end=clip.duration):Vec[][]{
  return robot.coefficients.flatMap((c,i)=>{
    const a=robot.knots[i],b=Math.min(end,robot.knots[i+1]),h=b-a;if(h<=0)return [];
    const p=c[0],q=priorityPosition(robot,b),v=priorityPosition(robot,b,1);
    return [[p,p.map((x,k)=>x+h*c[1][k]/3),q.map((x,k)=>x-h*v[k]/3),q] as Vec[]];
  });
}
