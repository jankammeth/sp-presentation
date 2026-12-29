/** Saved motion and exact cubic geometry, independent of the scene renderer. */
import clip from '../../assets/building-obstacles/clip.json';
export const obstacleClip=clip;
export type Vec=number[];
export type ObstacleRobot={knots:number[];coefficients:number[][][]};
export function obstaclePosition(robot:ObstacleRobot,time:number,derivative=0):Vec{
  const t=Math.max(robot.knots[0],Math.min(robot.knots.at(-1)!,time));let i=0;
  while(i<robot.coefficients.length-1&&robot.knots[i+1]<=t)i++;
  const h=t-robot.knots[i],c=robot.coefficients[i];
  if(derivative>=4)return c[0].map(()=>0);
  if(derivative===3)return c[3].map(v=>6*v);
  if(derivative===2)return c[2].map((v,k)=>2*v+6*h*c[3][k]);
  if(derivative===1)return c[1].map((v,k)=>v+2*h*c[2][k]+3*h*h*c[3][k]);
  return c[0].map((v,k)=>v+h*(c[1][k]+h*(c[2][k]+h*c[3][k])));
}
export function obstacleBeziers(robot:ObstacleRobot,end=clip.duration){
  return robot.coefficients.flatMap((c,i)=>{
    const start=robot.knots[i],stop=Math.min(end,robot.knots[i+1]),h=stop-start;if(h<=0)return [];
    const a=c[0],b=a.map((v,k)=>v+h*c[1][k]/3),d=obstaclePosition(robot,stop);
    const e=d.map((v,k)=>v-h*(c[1][k]+2*h*c[2][k]+3*h*h*c[3][k])/3);
    return [{start,end:stop,points:[a,b,e,d]}];
  });
}
export function curvePoint(p:Vec[],t:number){
  const weights=[(1-t)**3,3*(1-t)**2*t,3*(1-t)*t*t,t**3];
  return p[0].map((_,k)=>p.reduce((s,v,i)=>s+weights[i]*v[k],0));
}
function curveDerivative(p:Vec[],t:number){
  return p[0].map((_,k)=>3*((1-t)**2*(p[1][k]-p[0][k])+2*t*(1-t)*(p[2][k]-p[1][k])+t*t*(p[3][k]-p[2][k])));
}
export function restrictCurve(p:Vec[],a:number,b:number){
  const x=curvePoint(p,a),y=curvePoint(p,b),v=curveDerivative(p,a),w=curveDerivative(p,b),h=(b-a)/3;
  return [x,x.map((n,k)=>n+h*v[k]),y.map((n,k)=>n-h*w[k]),y];
}
/** Exact restriction to a physical-time interval, including a cut inside a cubic. */
export function obstacleBezierInterval(robot:ObstacleRobot,start:number,end=clip.duration){
  return obstacleBeziers(robot,end).flatMap(piece=>{
    if(piece.end<=start)return [];
    if(piece.start>=start)return [piece];
    const u=(start-piece.start)/(piece.end-piece.start);
    return [{start,end:piece.end,points:restrictCurve(piece.points,u,1)}];
  });
}
export function obstacleRouteIntervals(robot:ObstacleRobot,time:number){
  const t=Math.max(robot.knots[0],Math.min(robot.knots.at(-1)!,time));
  return {trace:obstacleBeziers(robot,t),remaining:obstacleBezierInterval(robot,t)};
}
const dot=(a:Vec,b:Vec)=>a.reduce((s,v,k)=>s+v*b[k],0);
const epsilon=1e-8;
/** Isolate every cubic/plane root between derivative extrema, including tangencies. */
export function splitCurveAtPlane(points:Vec[],normal:Vec,offset:number){
  const d=points.map(p=>dot(p,normal)-offset);
  if(d.every(v=>Math.abs(v)<epsilon))return [{points,side:'coplanar' as const}];
  if(d.every(v=>v>=-epsilon))return [{points,side:'front' as const}];
  if(d.every(v=>v<=epsilon))return [{points,side:'back' as const}];
  const [a,b,c,e]=[d[3]-3*d[2]+3*d[1]-d[0],3*(d[2]-2*d[1]+d[0]),3*(d[1]-d[0]),d[0]];
  const f=(t:number)=>((a*t+b)*t+c)*t+e;
  const critical:number[]=[];
  if(Math.abs(a)<1e-14){if(Math.abs(b)>1e-14)critical.push(-c/(2*b));}
  else{
    const discriminant=4*b*b-12*a*c;
    if(discriminant>=0){const r=Math.sqrt(discriminant);critical.push((-2*b-r)/(6*a),(-2*b+r)/(6*a));}
  }
  const cuts=[0,...critical.filter(t=>t>0&&t<1).sort((a,b)=>a-b),1],roots:number[]=[];
  for(const t of cuts)if(Math.abs(f(t))<1e-11)roots.push(t);
  for(let i=0;i<cuts.length-1;i++){
    let left=cuts[i],right=cuts[i+1],fl=f(left);if(fl*f(right)>=0)continue;
    for(let j=0;j<45;j++){const mid=(left+right)/2,fm=f(mid);if(fl*fm<=0)right=mid;else{left=mid;fl=fm;}}
    roots.push((left+right)/2);
  }
  const boundaries=[0,...roots.filter(t=>t>1e-10&&t<1-1e-10).sort((a,b)=>a-b).filter((t,i,ts)=>!i||t-ts[i-1]>1e-9),1];
  return boundaries.slice(0,-1).map((a,i)=>({points:restrictCurve(points,a,boundaries[i+1]),side:f((a+boundaries[i+1])/2)>=0?'front' as const:'back' as const}));
}
